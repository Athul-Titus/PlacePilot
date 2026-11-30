import { describe, expect, it } from 'vitest';
import { isSafeZipPath, validateBackupManifest } from './zipBackup';

describe('zipBackup security', () => {
  it('rejects path traversal and absolute paths', () => {
    expect(isSafeZipPath('data/applications.json')).toBe(true);
    expect(isSafeZipPath('../etc/passwd')).toBe(false);
    expect(isSafeZipPath('files/../../secret')).toBe(false);
    expect(isSafeZipPath('/abs/path.json')).toBe(false);
    expect(isSafeZipPath('C:\\Windows\\system32')).toBe(false);
  });

  it('validates backup manifest schema version', () => {
    expect(() => validateBackupManifest({ app: 'Other', schema_version: 1 })).toThrow();
    expect(() => validateBackupManifest({ app: 'PlacePilot', schema_version: 99 })).toThrow();
    const ok = validateBackupManifest({
      app: 'PlacePilot',
      schema_version: 1,
      exported_at: '2026-11-30T00:00:00Z',
      tables: { applications: 10 },
    });
    expect(ok.schema_version).toBe(1);
  });
});
