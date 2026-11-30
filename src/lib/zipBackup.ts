import JSZip from 'jszip';
import { supabase } from '@/lib/supabase';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupManifest {
  app: 'PlacePilot';
  schema_version: number;
  exported_at: string;
  tables: Record<string, number>;
}

export function isSafeZipPath(entryPath: string): boolean {
  if (!entryPath) return false;
  if (entryPath.startsWith('/') || entryPath.startsWith('\\')) return false;
  if (/^[a-zA-Z]:/.test(entryPath)) return false;
  const parts = entryPath.split(/[/\\]/);
  return !parts.some((p) => p === '..' || p === '');
}

export function validateBackupManifest(raw: unknown): BackupManifest {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup manifest.');
  }
  const m = raw as Partial<BackupManifest>;
  if (m.app !== 'PlacePilot' || typeof m.schema_version !== 'number') {
    throw new Error('Unrecognised backup format.');
  }
  if (m.schema_version > BACKUP_SCHEMA_VERSION) {
    throw new Error(`Unsupported backup schema version: ${m.schema_version}`);
  }
  return m as BackupManifest;
}

const BACKUP_TABLES = [
  'companies',
  'applications',
  'job_descriptions',
  'company_research',
  'selection_rounds',
  'communications',
  'preparation_plans',
  'tasks',
  'resumes',
  'resume_versions',
  'application_resumes',
  'attachments',
  'resources',
  'interview_experiences',
  'activity_logs',
  'calendar_events',
  'user_settings',
] as const;

export async function exportFullBackupZip(): Promise<Blob> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const zip = new JSZip();
  const dataFolder = zip.folder('data')!;
  const filesFolder = zip.folder('files')!;
  const tableCounts: Record<string, number> = {};

  for (const tbl of BACKUP_TABLES) {
    const { data, error } = await supabase.from(tbl).select('*');
    if (error) throw error;
    const rows = data ?? [];
    tableCounts[tbl] = rows.length;
    dataFolder.file(`${tbl}.json`, JSON.stringify(rows, null, 2));

    if (tbl === 'resume_versions' || tbl === 'attachments') {
      const bucket = tbl === 'resume_versions' ? 'resumes' : 'attachments';
      for (const row of rows as { storage_path?: string }[]) {
        if (!row.storage_path || !isSafeZipPath(row.storage_path)) continue;
        const { data: blob } = await supabase.storage.from(bucket).download(row.storage_path);
        if (blob) {
          filesFolder.file(`${bucket}/${row.storage_path}`, blob);
        }
      }
    }
  }

  const manifest: BackupManifest = {
    app: 'PlacePilot',
    schema_version: BACKUP_SCHEMA_VERSION,
    exported_at: new Date().toISOString(),
    tables: tableCounts,
  };
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export async function previewBackupZip(file: File): Promise<{
  manifest: BackupManifest;
  fileCount: number;
}> {
  const zip = await JSZip.loadAsync(file);
  for (const name of Object.keys(zip.files)) {
    if (!zip.files[name].dir && !isSafeZipPath(name)) {
      throw new Error(`Unsafe path detected in ZIP archive: ${name}`);
    }
  }
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) throw new Error('Backup ZIP is missing manifest.json');
  const manifest = validateBackupManifest(JSON.parse(await manifestFile.async('string')));
  const fileCount = Object.keys(zip.files).filter((k) => k.startsWith('files/') && !zip.files[k].dir).length;
  return { manifest, fileCount };
}
