export declare const COMMAND_REGISTRY: {
    readonly setup: {
        readonly label: "安装 statusLine";
        readonly path: "commands/setup.md";
        readonly command: "/claude-hud-plus:setup";
        readonly requiresConfirm: true;
    };
    readonly configure: {
        readonly label: "对话式配置";
        readonly path: "commands/configure.md";
        readonly command: "/claude-hud-plus:configure";
        readonly requiresConfirm: true;
    };
    readonly ui: {
        readonly label: "打开配置页面";
        readonly path: "commands/ui.md";
        readonly command: "/claude-hud-plus:ui";
        readonly requiresConfirm: true;
    };
};
export type CommandName = keyof typeof COMMAND_REGISTRY;
//# sourceMappingURL=command-items.d.ts.map