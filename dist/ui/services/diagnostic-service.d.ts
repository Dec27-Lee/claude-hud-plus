type DiagnosticStatus = 'ok' | 'warning' | 'error' | 'info';
type DiagnosticCategory = 'statusline' | 'config' | 'render' | 'terminal' | 'ccr';
type DiagnosticScenario = 'not-visible' | 'not-updated' | 'preview-differs' | 'model-name' | 'width' | 'ccr';
export interface DiagnosticCheck {
    id: string;
    category: DiagnosticCategory;
    scenarios: DiagnosticScenario[];
    status: DiagnosticStatus;
    title: string;
    summary: string;
    details: string[];
    suggestion?: string;
    action?: {
        label: string;
        type: 'open-json' | 'copy' | 'repair-statusline' | 'run-setup';
        confirmRequired?: boolean;
    };
}
export interface DiagnosticScenarioDefinition {
    id: DiagnosticScenario;
    title: string;
    description: string;
}
export interface DiagnosticsReport {
    overall: {
        status: DiagnosticStatus;
        summary: string;
        counts: Record<DiagnosticStatus, number>;
    };
    scenarios: DiagnosticScenarioDefinition[];
    checks: DiagnosticCheck[];
    raw: Record<string, unknown>;
}
export declare function getDiagnosticsReport(): DiagnosticsReport;
export {};
//# sourceMappingURL=diagnostic-service.d.ts.map