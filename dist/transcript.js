import * as fs from 'fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as readline from 'readline';
import { createHash } from 'node:crypto';
import { getHudPluginDir } from './claude-config-dir.js';
import { writePrivateFile } from './utils/private-cache.js';
const TRANSCRIPT_CACHE_VERSION = 6;
const TRANSCRIPT_CACHE_TAIL_BYTES = 4096;
let createReadStreamImpl = fs.createReadStream;
function normalizeTokenCount(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return 0;
    }
    return Math.max(0, Math.trunc(value));
}
function normalizeSessionTokens(tokens) {
    if (!tokens || typeof tokens !== 'object') {
        return undefined;
    }
    const raw = tokens;
    return {
        inputTokens: normalizeTokenCount(raw.inputTokens),
        outputTokens: normalizeTokenCount(raw.outputTokens),
        cacheCreationTokens: normalizeTokenCount(raw.cacheCreationTokens),
        cacheReadTokens: normalizeTokenCount(raw.cacheReadTokens),
    };
}
function getTranscriptCachePath(transcriptPath, homeDir) {
    const hash = createHash('sha256').update(path.resolve(transcriptPath)).digest('hex');
    return path.join(getHudPluginDir(homeDir), 'transcript-cache', `${hash}.json`);
}
function canonicalizeTranscriptPath(transcriptPath) {
    try {
        return fs.realpathSync(transcriptPath);
    }
    catch {
        return null;
    }
}
function readTranscriptFileState(transcriptPath) {
    try {
        const stat = fs.statSync(transcriptPath);
        if (!stat.isFile()) {
            return null;
        }
        return {
            mtimeMs: stat.mtimeMs,
            size: stat.size,
        };
    }
    catch {
        return null;
    }
}
function serializeTranscriptData(data) {
    return {
        tools: data.tools.map((tool) => ({
            ...tool,
            startTime: tool.startTime.toISOString(),
            endTime: tool.endTime?.toISOString(),
        })),
        agents: data.agents.map((agent) => ({
            ...agent,
            startTime: agent.startTime.toISOString(),
            endTime: agent.endTime?.toISOString(),
        })),
        todos: data.todos.map((todo) => ({ ...todo })),
        sessionStart: data.sessionStart?.toISOString(),
        sessionName: data.sessionName,
        lastAssistantResponseAt: data.lastAssistantResponseAt?.toISOString(),
        sessionTokens: data.sessionTokens,
        lastCompactBoundaryAt: data.lastCompactBoundaryAt?.toISOString(),
        lastCompactPostTokens: data.lastCompactPostTokens,
        compactionCount: data.compactionCount,
    };
}
function deserializeTranscriptData(data) {
    return {
        tools: data.tools.map((tool) => ({
            ...tool,
            startTime: new Date(tool.startTime),
            endTime: tool.endTime ? new Date(tool.endTime) : undefined,
        })),
        agents: data.agents.map((agent) => ({
            ...agent,
            startTime: new Date(agent.startTime),
            endTime: agent.endTime ? new Date(agent.endTime) : undefined,
        })),
        todos: data.todos.map((todo) => ({ ...todo })),
        sessionStart: data.sessionStart ? new Date(data.sessionStart) : undefined,
        sessionName: data.sessionName,
        lastAssistantResponseAt: data.lastAssistantResponseAt ? new Date(data.lastAssistantResponseAt) : undefined,
        sessionTokens: normalizeSessionTokens(data.sessionTokens),
        lastCompactBoundaryAt: data.lastCompactBoundaryAt ? new Date(data.lastCompactBoundaryAt) : undefined,
        lastCompactPostTokens: typeof data.lastCompactPostTokens === 'number' ? data.lastCompactPostTokens : undefined,
        compactionCount: typeof data.compactionCount === 'number' && Number.isFinite(data.compactionCount)
            ? Math.max(0, Math.trunc(data.compactionCount))
            : undefined,
    };
}
function readTranscriptCacheFile(transcriptPath) {
    try {
        const cachePath = getTranscriptCachePath(transcriptPath, os.homedir());
        const raw = fs.readFileSync(cachePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed.version !== TRANSCRIPT_CACHE_VERSION
            || !parsed.data
            || !parsed.transcriptPath
            || parsed.transcriptPath !== path.resolve(transcriptPath)
            || !parsed.transcriptState) {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
function hasSameTranscriptState(left, right) {
    return left.mtimeMs === right.mtimeMs && left.size === right.size;
}
function readTranscriptTailFingerprint(transcriptPath, state) {
    if (state.size <= 0) {
        return undefined;
    }
    const length = Math.min(state.size, TRANSCRIPT_CACHE_TAIL_BYTES);
    const start = state.size - length;
    const buffer = Buffer.alloc(length);
    let fd;
    try {
        fd = fs.openSync(transcriptPath, 'r');
        const bytesRead = fs.readSync(fd, buffer, 0, length, start);
        return createHash('sha256').update(buffer.subarray(0, bytesRead)).digest('hex');
    }
    catch {
        return undefined;
    }
    finally {
        if (fd !== undefined) {
            try {
                fs.closeSync(fd);
            }
            catch {
                // Ignore close failures; a missing fingerprint only disables incremental reuse.
            }
        }
    }
}
function canReuseTranscriptCacheIncrementally(transcriptPath, cache, state) {
    if (cache.transcriptState.size <= 0
        || cache.transcriptState.size >= state.size
        || cache.transcriptState.mtimeMs > state.mtimeMs
        || !cache.parserState?.tailFingerprint) {
        return false;
    }
    return cache.parserState.tailFingerprint === readTranscriptTailFingerprint(transcriptPath, cache.transcriptState);
}
function fileEndsWithLineBreak(transcriptPath, state) {
    if (state.size <= 0) {
        return true;
    }
    let fd;
    try {
        fd = fs.openSync(transcriptPath, 'r');
        const buffer = Buffer.alloc(1);
        fs.readSync(fd, buffer, 0, 1, state.size - 1);
        return buffer[0] === 0x0a || buffer[0] === 0x0d;
    }
    catch {
        return false;
    }
    finally {
        if (fd !== undefined) {
            try {
                fs.closeSync(fd);
            }
            catch {
                // Ignore close failures; this only disables cache writes for doubtful tails.
            }
        }
    }
}
function writeTranscriptCache(transcriptPath, state, data, parserState) {
    try {
        const cachePath = getTranscriptCachePath(transcriptPath, os.homedir());
        const payload = {
            version: TRANSCRIPT_CACHE_VERSION,
            transcriptPath: path.resolve(transcriptPath),
            transcriptState: state,
            data: serializeTranscriptData(data),
            parserState: {
                ...parserState,
                tailFingerprint: readTranscriptTailFingerprint(transcriptPath, state),
            },
        };
        writePrivateFile(cachePath, JSON.stringify(payload));
    }
    catch {
        // Cache failures are non-fatal; fall back to fresh parsing next time.
    }
}
export async function parseTranscript(transcriptPath) {
    let result = {
        tools: [],
        agents: [],
        todos: [],
    };
    if (!transcriptPath || !fs.existsSync(transcriptPath)) {
        return result;
    }
    const canonicalTranscriptPath = canonicalizeTranscriptPath(transcriptPath);
    if (!canonicalTranscriptPath) {
        return result;
    }
    const transcriptState = readTranscriptFileState(canonicalTranscriptPath);
    if (!transcriptState) {
        return result;
    }
    const cached = readTranscriptCacheFile(canonicalTranscriptPath);
    if (cached && hasSameTranscriptState(cached.transcriptState, transcriptState)) {
        return deserializeTranscriptData(cached.data);
    }
    const toolMap = new Map();
    const agentMap = new Map();
    let latestTodos = [];
    const taskIdToIndex = new Map();
    const queueCompletionMap = new Map();
    let latestSlug;
    let customTitle;
    let lastCompactBoundaryAt;
    let lastCompactPostTokens;
    let compactionCount = 0;
    let sessionTokens = {
        inputTokens: 0,
        outputTokens: 0,
        cacheCreationTokens: 0,
        cacheReadTokens: 0,
    };
    let streamStart = 0;
    if (cached && canReuseTranscriptCacheIncrementally(canonicalTranscriptPath, cached, transcriptState)) {
        result = deserializeTranscriptData(cached.data);
        for (const tool of result.tools) {
            toolMap.set(tool.id, { ...tool });
        }
        for (const agent of result.agents) {
            agentMap.set(agent.id, { ...agent });
        }
        latestTodos = result.todos.map((todo) => ({ ...todo }));
        for (const [taskId, index] of cached.parserState?.taskIdToIndex ?? []) {
            if (typeof taskId === 'string' && Number.isInteger(index) && index >= 0 && index < latestTodos.length) {
                taskIdToIndex.set(taskId, index);
            }
        }
        latestSlug = cached.parserState?.latestSlug ?? result.sessionName;
        customTitle = cached.parserState?.customTitle;
        lastCompactBoundaryAt = result.lastCompactBoundaryAt;
        lastCompactPostTokens = result.lastCompactPostTokens;
        compactionCount = result.compactionCount ?? 0;
        sessionTokens = result.sessionTokens
            ? { ...result.sessionTokens }
            : sessionTokens;
        streamStart = cached.transcriptState.size;
    }
    let parsedCleanly = false;
    let malformedLine = false;
    let lastNonEmptyLineMalformed = false;
    try {
        const fileStream = streamStart > 0
            ? createReadStreamImpl(canonicalTranscriptPath, { start: streamStart })
            : createReadStreamImpl(canonicalTranscriptPath);
        const rl = readline.createInterface({
            input: fileStream,
            crlfDelay: Infinity,
        });
        for await (const line of rl) {
            if (!line.trim())
                continue;
            try {
                const entry = JSON.parse(line);
                if (entry.type === 'custom-title' && typeof entry.customTitle === 'string') {
                    customTitle = entry.customTitle;
                }
                else if (typeof entry.slug === 'string') {
                    latestSlug = entry.slug;
                }
                // Accumulate token usage from assistant messages
                if (entry.type === 'assistant' && entry.message?.usage) {
                    const usage = entry.message.usage;
                    sessionTokens.inputTokens += normalizeTokenCount(usage.input_tokens);
                    sessionTokens.outputTokens += normalizeTokenCount(usage.output_tokens);
                    sessionTokens.cacheCreationTokens += normalizeTokenCount(usage.cache_creation_input_tokens);
                    sessionTokens.cacheReadTokens += normalizeTokenCount(usage.cache_read_input_tokens);
                }
                // Track Claude Code's compact_boundary marker. Both manual (/compact)
                // and auto compaction emit this system entry with compactMetadata; we
                // take the most recent one's timestamp so callers can distinguish a
                // legitimate post-compact zero frame from a transient stdin glitch.
                if (entry.type === 'system' && entry.subtype === 'compact_boundary') {
                    const ts = entry.timestamp ? new Date(entry.timestamp) : null;
                    if (ts && !Number.isNaN(ts.getTime())) {
                        compactionCount += 1;
                        if (!lastCompactBoundaryAt || ts.getTime() > lastCompactBoundaryAt.getTime()) {
                            lastCompactBoundaryAt = ts;
                            const post = entry.compactMetadata?.postTokens;
                            lastCompactPostTokens = typeof post === 'number' && Number.isFinite(post) && post >= 0
                                ? Math.trunc(post)
                                : undefined;
                        }
                    }
                }
                // Capture accurate background-agent completion timestamps from queue-operation entries.
                // The tool_result timestamp in the parent transcript is written at launch time, not
                // when the agent actually finishes, so we override with the enqueue timestamp.
                if (entry.type === 'queue-operation' && entry.operation === 'enqueue' && entry.content) {
                    const taskIdMatch = entry.content.match(/<task-id>([^<]+)<\/task-id>/);
                    const toolUseIdMatch = entry.content.match(/<tool-use-id>([^<]+)<\/tool-use-id>/);
                    if (taskIdMatch && toolUseIdMatch && entry.timestamp) {
                        const ts = new Date(entry.timestamp);
                        if (!Number.isNaN(ts.getTime())) {
                            queueCompletionMap.set(toolUseIdMatch[1], ts);
                        }
                    }
                }
                processEntry(entry, toolMap, agentMap, taskIdToIndex, latestTodos, result);
                lastNonEmptyLineMalformed = false;
            }
            catch {
                // Skip malformed lines. Only withhold cache writes when the malformed
                // line is the current unterminated tail; completed historical bad lines
                // should not permanently disable incremental parsing for long sessions.
                malformedLine = true;
                lastNonEmptyLineMalformed = true;
            }
        }
        parsedCleanly = !malformedLine
            || !lastNonEmptyLineMalformed
            || fileEndsWithLineBreak(canonicalTranscriptPath, transcriptState);
    }
    catch {
        // Return partial results on error
    }
    // Resolve agent completion: prefer queue-operation timestamps (accurate for
    // background agents), fall back to tool_result timestamps (inline agents).
    // Status is deferred so background agents show ◐ until they truly finish.
    for (const [toolUseId, endTime] of queueCompletionMap) {
        const agent = agentMap.get(toolUseId);
        if (agent?.background) {
            agent.endTime = endTime;
            agent.status = 'completed';
        }
    }
    for (const agent of agentMap.values()) {
        if (agent.status === 'running' && agent.endTime) {
            agent.status = 'completed';
        }
    }
    result.tools = Array.from(toolMap.values()).slice(-20);
    result.agents = Array.from(agentMap.values()).slice(-10);
    result.todos = latestTodos;
    result.sessionName = customTitle ?? latestSlug;
    result.sessionTokens = sessionTokens;
    result.lastCompactBoundaryAt = lastCompactBoundaryAt;
    result.lastCompactPostTokens = lastCompactPostTokens;
    result.compactionCount = compactionCount;
    if (parsedCleanly) {
        writeTranscriptCache(canonicalTranscriptPath, transcriptState, result, {
            taskIdToIndex: Array.from(taskIdToIndex.entries()),
            latestSlug,
            customTitle,
        });
    }
    return result;
}
export function _setCreateReadStreamForTests(impl) {
    createReadStreamImpl = impl ?? fs.createReadStream;
}
function processEntry(entry, toolMap, agentMap, taskIdToIndex, latestTodos, result) {
    const timestamp = entry.timestamp ? new Date(entry.timestamp) : new Date();
    const hasValidTimestamp = !Number.isNaN(timestamp.getTime());
    if (!result.sessionStart && entry.timestamp && hasValidTimestamp) {
        result.sessionStart = timestamp;
    }
    if (entry.type === 'assistant' && entry.timestamp && hasValidTimestamp) {
        result.lastAssistantResponseAt = timestamp;
    }
    const content = entry.message?.content;
    if (!content || !Array.isArray(content))
        return;
    for (const block of content) {
        if (block.type === 'tool_use' && block.id && block.name) {
            const toolEntry = {
                id: block.id,
                name: block.name,
                target: extractTarget(block.name, block.input),
                status: 'running',
                startTime: timestamp,
            };
            if (block.name === 'Task' || block.name === 'Agent') {
                const input = block.input;
                const agentEntry = {
                    id: block.id,
                    type: input?.subagent_type ?? 'agent',
                    model: input?.model ?? undefined,
                    description: input?.description ?? undefined,
                    status: 'running',
                    startTime: timestamp,
                    background: input?.run_in_background === true,
                };
                agentMap.set(block.id, agentEntry);
            }
            else if (block.name === 'TodoWrite') {
                const input = block.input;
                if (input?.todos && Array.isArray(input.todos)) {
                    // Build a FIFO queue of taskIds per content string, ordered by the
                    // old array position. Two todos that share the same content must
                    // each get their own taskId back after the rebuild, so we cannot
                    // collapse duplicates to one index.
                    const contentToTaskIds = new Map();
                    const taskIdsByOldIndex = [];
                    for (const [taskId, idx] of taskIdToIndex) {
                        if (idx < latestTodos.length) {
                            taskIdsByOldIndex.push([idx, taskId]);
                        }
                    }
                    taskIdsByOldIndex.sort((a, b) => a[0] - b[0]);
                    for (const [idx, taskId] of taskIdsByOldIndex) {
                        const content = latestTodos[idx].content;
                        const ids = contentToTaskIds.get(content) ?? [];
                        ids.push(taskId);
                        contentToTaskIds.set(content, ids);
                    }
                    latestTodos.length = 0;
                    taskIdToIndex.clear();
                    latestTodos.push(...input.todos);
                    // Consume one queued taskId per new todo that matches by content,
                    // so duplicate-content items still each get their own taskId.
                    for (let i = 0; i < latestTodos.length; i++) {
                        const ids = contentToTaskIds.get(latestTodos[i].content);
                        if (ids && ids.length > 0) {
                            const taskId = ids.shift();
                            taskIdToIndex.set(taskId, i);
                            if (ids.length === 0) {
                                contentToTaskIds.delete(latestTodos[i].content);
                            }
                        }
                    }
                }
            }
            else if (block.name === 'TaskCreate') {
                const input = block.input;
                const subject = typeof input?.subject === 'string' ? input.subject : '';
                const description = typeof input?.description === 'string' ? input.description : '';
                const content = subject || description || 'Untitled task';
                const status = normalizeTaskStatus(input?.status) ?? 'pending';
                latestTodos.push({ content, status });
                const rawTaskId = input?.taskId;
                const taskId = typeof rawTaskId === 'string' || typeof rawTaskId === 'number'
                    ? String(rawTaskId)
                    : block.id;
                if (taskId) {
                    taskIdToIndex.set(taskId, latestTodos.length - 1);
                }
            }
            else if (block.name === 'TaskUpdate') {
                const input = block.input;
                const index = resolveTaskIndex(input?.taskId, taskIdToIndex, latestTodos);
                if (index !== null) {
                    const status = normalizeTaskStatus(input?.status);
                    if (status) {
                        latestTodos[index].status = status;
                    }
                    const subject = typeof input?.subject === 'string' ? input.subject : '';
                    const description = typeof input?.description === 'string' ? input.description : '';
                    const content = subject || description;
                    if (content) {
                        latestTodos[index].content = content;
                    }
                }
            }
            else {
                toolMap.set(block.id, toolEntry);
            }
        }
        if (block.type === 'tool_result' && block.tool_use_id) {
            const tool = toolMap.get(block.tool_use_id);
            if (tool) {
                tool.status = block.is_error ? 'error' : 'completed';
                tool.endTime = timestamp;
            }
            const agent = agentMap.get(block.tool_use_id);
            if (agent && !agent.background) {
                agent.endTime = timestamp;
            }
        }
    }
}
function extractTarget(toolName, input) {
    if (!input)
        return undefined;
    switch (toolName) {
        case 'Read':
        case 'Write':
        case 'Edit':
            return input.file_path ?? input.path;
        case 'Glob':
            return input.pattern;
        case 'Grep':
            return input.pattern;
        case 'Skill':
            return typeof input.skill === 'string' && input.skill.trim().length > 0
                ? input.skill
                : undefined;
        case 'Bash':
            const cmd = input.command;
            return cmd?.slice(0, 30) + (cmd?.length > 30 ? '...' : '');
    }
    return undefined;
}
function resolveTaskIndex(taskId, taskIdToIndex, latestTodos) {
    if (typeof taskId === 'string' || typeof taskId === 'number') {
        const key = String(taskId);
        const mapped = taskIdToIndex.get(key);
        if (typeof mapped === 'number') {
            return mapped;
        }
        if (/^\d+$/.test(key)) {
            const numericIndex = Number.parseInt(key, 10) - 1;
            if (numericIndex >= 0 && numericIndex < latestTodos.length) {
                return numericIndex;
            }
        }
    }
    return null;
}
function normalizeTaskStatus(status) {
    if (typeof status !== 'string')
        return null;
    switch (status) {
        case 'pending':
        case 'not_started':
            return 'pending';
        case 'in_progress':
        case 'running':
            return 'in_progress';
        case 'completed':
        case 'complete':
        case 'done':
            return 'completed';
        default:
            return null;
    }
}
//# sourceMappingURL=transcript.js.map