export declare const ROW_ITEM_KEYS: readonly ["model", "contextBar", "contextValue", "project", "git", "addedDirs", "sessionTokens", "usage", "promptCache", "memory", "environment", "tools", "agents", "todos", "activity", "sessionTime", "compactions", "customLine"];
export declare const ROW_ITEM_REGISTRY: {
    readonly model: {
        readonly label: "模型名";
        readonly group: "core";
        readonly configPath: "display.showModel";
        readonly previewKind: "part";
    };
    readonly contextBar: {
        readonly label: "上下文进度条";
        readonly group: "core";
        readonly configPath: "display.showContextBar";
        readonly previewKind: "part";
    };
    readonly contextValue: {
        readonly label: "上下文数值";
        readonly group: "core";
        readonly configPath: "display.contextValue";
        readonly previewKind: "part";
    };
    readonly project: {
        readonly label: "项目名";
        readonly group: "project";
        readonly configPath: "display.showProject";
        readonly previewKind: "part";
    };
    readonly git: {
        readonly label: "Git 状态";
        readonly group: "project";
        readonly configPath: "gitStatus";
        readonly previewKind: "part";
    };
    readonly addedDirs: {
        readonly label: "额外工作目录";
        readonly group: "project";
        readonly configPath: "display.showAddedDirs";
        readonly previewKind: "part";
    };
    readonly sessionTokens: {
        readonly label: "会话 Token";
        readonly group: "tokens";
        readonly configPath: "display.showSessionTokens";
        readonly previewKind: "line";
    };
    readonly usage: {
        readonly label: "使用率";
        readonly group: "resource";
        readonly configPath: "display.showUsage";
        readonly previewKind: "line";
    };
    readonly promptCache: {
        readonly label: "提示缓存";
        readonly group: "resource";
        readonly configPath: "display.showPromptCache";
        readonly previewKind: "line";
    };
    readonly memory: {
        readonly label: "内存";
        readonly group: "resource";
        readonly configPath: "display.showMemoryUsage";
        readonly previewKind: "line";
    };
    readonly environment: {
        readonly label: "环境告警";
        readonly group: "resource";
        readonly configPath: "display.environmentThreshold";
        readonly previewKind: "line";
    };
    readonly tools: {
        readonly label: "工具活动";
        readonly group: "activity";
        readonly configPath: "display.showTools";
        readonly previewKind: "line";
    };
    readonly agents: {
        readonly label: "Agent 状态";
        readonly group: "activity";
        readonly configPath: "display.showAgents";
        readonly previewKind: "part";
    };
    readonly todos: {
        readonly label: "待办进度";
        readonly group: "activity";
        readonly configPath: "display.showTodos";
        readonly previewKind: "line";
    };
    readonly activity: {
        readonly label: "活动组合行";
        readonly group: "activity";
        readonly configPath: "activityLine";
        readonly previewKind: "line";
    };
    readonly sessionTime: {
        readonly label: "会话时间";
        readonly group: "time";
        readonly configPath: "display.showSessionStartDate/display.showLastResponseAt";
        readonly previewKind: "line";
    };
    readonly compactions: {
        readonly label: "压缩次数";
        readonly group: "time";
        readonly configPath: "display.showCompactions";
        readonly previewKind: "line";
    };
    readonly customLine: {
        readonly label: "自定义短语";
        readonly group: "custom";
        readonly configPath: "display.customLine";
        readonly previewKind: "line";
    };
};
//# sourceMappingURL=row-items.d.ts.map