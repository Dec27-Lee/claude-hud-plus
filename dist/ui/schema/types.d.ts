export type ConfigFieldControl = 'switch' | 'select' | 'number' | 'text' | 'color' | 'slider' | 'row-builder' | 'json';
export interface ConfigFieldOption {
    label: string;
    value: string | number | boolean;
}
export interface ConfigFieldSchema {
    key: string;
    label: string;
    description?: string;
    configPath: string;
    group: string;
    ui: ConfigFieldControl;
    options?: ConfigFieldOption[];
    defaultValue?: unknown;
    advanced?: boolean;
    requiresConfirm?: boolean;
}
export interface RowItemSchema {
    label: string;
    group: string;
    configPath: string;
    previewKind: 'part' | 'line';
    description?: string;
}
export interface CommandSchema {
    label: string;
    path: string;
    command: string;
    requiresConfirm?: boolean;
}
//# sourceMappingURL=types.d.ts.map