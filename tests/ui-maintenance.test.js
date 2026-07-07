import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runMaintenanceChecks } from '../dist/ui/services/maintenance-service.js';

test('maintenance checks pass for current registries', () => {
  const checks = runMaintenanceChecks();
  assert.ok(checks.length > 0);
  assert.ok(checks.some(check => check.id === 'ui-field-entries'));
  assert.deepEqual(checks.filter(check => !check.ok), []);
});
