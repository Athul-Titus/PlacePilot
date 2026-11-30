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

export interface RestoreSummary {
  restoredRows: number;
  restoredFiles: number;
  errors: string[];
}

export async function executeBackupRestore(
  file: File,
  currentUserId: string,
): Promise<RestoreSummary> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const zip = await JSZip.loadAsync(file);
  for (const name of Object.keys(zip.files)) {
    if (!zip.files[name].dir && !isSafeZipPath(name)) {
      throw new Error(`Unsafe path detected in ZIP archive: ${name}`);
    }
  }

  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) throw new Error('Backup ZIP is missing manifest.json');
  validateBackupManifest(JSON.parse(await manifestFile.async('string')));

  let restoredRows = 0;
  let restoredFiles = 0;
  const errors: string[] = [];

  // 1. Restore private files first
  for (const [entryPath, zipObj] of Object.entries(zip.files)) {
    if (zipObj.dir || !entryPath.startsWith('files/')) continue;
    const rel = entryPath.slice('files/'.length);
    const slashIdx = rel.indexOf('/');
    if (slashIdx <= 0) continue;
    const bucket = rel.slice(0, slashIdx);
    const storagePath = rel.slice(slashIdx + 1);
    if (!['resumes', 'attachments', 'resources'].includes(bucket) || !isSafeZipPath(storagePath)) {
      continue;
    }

    try {
      const blob = await zipObj.async('blob');
      const { error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, blob, { upsert: false });
      if (!error) {
        restoredFiles++;
      } else if (!error.message.toLowerCase().includes('already exists')) {
        errors.push(`File ${storagePath}: ${error.message}`);
      }
    } catch (err) {
      errors.push(`File ${storagePath}: ${err instanceof Error ? err.message : 'Upload failed'}`);
    }
  }

  // 2. Restore tables in topological order (skipping duplicates safely)
  for (const tbl of BACKUP_TABLES) {
    const jsonEntry = zip.file(`data/${tbl}.json`);
    if (!jsonEntry) continue;

    try {
      const rawRows = JSON.parse(await jsonEntry.async('string')) as Record<string, unknown>[];
      if (!Array.isArray(rawRows) || rawRows.length === 0) continue;

      const scopedRows = rawRows.map((row) => ({
        ...row,
        user_id: currentUserId,
      }));

      const conflictCol = tbl === 'user_settings' ? 'user_id' : 'id';
      const batchSize = 100;
      for (let i = 0; i < scopedRows.length; i += batchSize) {
        const batch = scopedRows.slice(i, i + batchSize);
        const { error } = await supabase
          .from(tbl)
          .upsert(batch, { onConflict: conflictCol, ignoreDuplicates: true });
        if (error) {
          errors.push(`Table ${tbl}: ${error.message}`);
        } else {
          restoredRows += batch.length;
        }
      }
    } catch (err) {
      errors.push(`Table ${tbl}: ${err instanceof Error ? err.message : 'Restore failed'}`);
    }
  }

  return { restoredRows, restoredFiles, errors };
}
