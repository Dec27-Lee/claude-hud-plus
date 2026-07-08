import { yellow, green, labelTitle, labelValue } from './colors.js';
const MAX_RECENT_COMPLETED = 2;
const MAX_AGENTS_SHOWN = 3;
export function renderAgentsLine(ctx) {
    return renderAgents(ctx, '\n');
}
export function renderAgentsPart(ctx) {
    return renderAgents(ctx, ' | ');
}
function renderAgents(ctx, separator) {
    const { agents } = ctx.transcript;
    const colors = ctx.config?.colors;
    const runningAgents = agents.filter((a) => a.status === 'running');
    const recentCompleted = agents
        .filter((a) => a.status === 'completed')
        .slice(-MAX_RECENT_COMPLETED);
    const seen = new Set();
    const toShow = [...runningAgents, ...recentCompleted]
        .filter((a) => {
        if (seen.has(a.id))
            return false;
        seen.add(a.id);
        return true;
    })
        .slice(-MAX_AGENTS_SHOWN);
    if (toShow.length === 0) {
        return null;
    }
    return toShow.map(agent => formatAgent(agent, colors)).join(separator);
}
function getStatusIcon(status) {
    switch (status) {
        case 'running':
            return yellow('◐');
        case 'completed':
        default:
            return green('✓');
    }
}
function formatAgent(agent, colors) {
    const statusIcon = getStatusIcon(agent.status);
    const type = labelTitle(agent.type, colors);
    const model = agent.model ? labelValue(`[${agent.model}]`, colors) : '';
    const desc = agent.description
        ? labelValue(`: ${truncateDesc(agent.description)}`, colors)
        : '';
    const elapsed = formatElapsed(agent);
    return `${statusIcon} ${type}${model ? ` ${model}` : ''}${desc} ${labelValue(`(${elapsed})`, colors)}`;
}
function truncateDesc(desc, maxLen = 40) {
    if (desc.length <= maxLen)
        return desc;
    return desc.slice(0, maxLen - 3) + '...';
}
function formatElapsed(agent) {
    const now = Date.now();
    const start = agent.startTime.getTime();
    const end = agent.endTime?.getTime() ?? now;
    const ms = Math.max(0, end - start);
    if (ms < 1000)
        return '<1s';
    if (ms < 60_000)
        return `${Math.round(ms / 1000)}s`;
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    if (mins < 60)
        return `${mins}m ${secs}s`;
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hours}h ${remainingMins}m`;
}
//# sourceMappingURL=agents-line.js.map