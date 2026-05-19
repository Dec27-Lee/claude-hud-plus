export interface MaintenanceCheck {
    id: string;
    label: string;
    ok: boolean;
    details: string[];
}
export declare function runMaintenanceChecks(): MaintenanceCheck[];
//# sourceMappingURL=maintenance-service.d.ts.map