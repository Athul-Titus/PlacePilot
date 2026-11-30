import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/app/ThemeProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { useApplications } from '@/hooks/useApplications';
import {
  emptyTrash,
  permanentlyDeleteApplication,
  restoreArchivedApplication,
  restoreDeletedApplication,
} from '@/services/applications';
import { buildApplicationsCsv, buildCsvTemplate } from '@/lib/csv';
import {
  executeBackupRestore,
  exportFullBackupZip,
  previewBackupZip,
  type BackupManifest,
  type RestoreSummary,
} from '@/lib/zipBackup';
import { PageHeader } from '@/components/common/PageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CsvImportDialog } from '@/features/import-export/CsvImportDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const qc = useQueryClient();

  const { data: allApps = [] } = useApplications({ includeArchived: true });
  const { data: archivedApps = [] } = useApplications({ onlyArchived: true });
  const { data: deletedApps = [] } = useApplications({ onlyDeleted: true });

  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupPreview, setBackupPreview] = useState<{
    manifest: BackupManifest;
    fileCount: number;
  } | null>(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreSummary, setRestoreSummary] = useState<RestoreSummary | null>(null);

  const [purgeTargetId, setPurgeTargetId] = useState<string | null>(null);
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);
  const [purging, setPurging] = useState(false);

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Account security, appearance, CSV import/export, full ZIP backup/restore, and recovery."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent-accessible" />
              Account &amp; Security
            </CardTitle>
            <CardDescription>
              All records and private files are owned by your authenticated account via PostgreSQL
              RLS.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-md border border-border bg-elevated/50 p-3 space-y-1">
              <p className="font-medium text-foreground">
                {(user?.user_metadata?.full_name as string) ?? 'Authenticated User'}
              </p>
              <p className="text-xs font-mono text-secondary-foreground">{user?.email}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => void signOut()}>
              Sign Out
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Midnight Black (default), Frost White, or System theme.</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            {(['dark', 'light', 'system'] as const).map((t) => (
              <Button
                key={t}
                size="sm"
                variant={theme === t ? 'default' : 'outline'}
                className="capitalize"
                onClick={() => setTheme(t)}
              >
                {t}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle>Import, Export &amp; Full Backup</CardTitle>
          <CardDescription>
            Export formula-safe CSVs, import with column mapping, or download/restore a full ZIP
            backup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() =>
                downloadBlob(
                  new Blob([buildCsvTemplate()], { type: 'text/csv;charset=utf-8;' }),
                  'placepilot-template.csv',
                )
              }
            >
              <Download className="h-4 w-4" />
              CSV Template
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() =>
                downloadBlob(
                  new Blob([buildApplicationsCsv(allApps)], { type: 'text/csv;charset=utf-8;' }),
                  `placepilot-applications-${new Date().toISOString().slice(0, 10)}.csv`,
                )
              }
            >
              <Download className="h-4 w-4" />
              Export All CSV ({allApps.length})
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setCsvImportOpen(true)}
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>

            <Button
              size="sm"
              className="gap-1.5"
              disabled={exportingZip}
              onClick={async () => {
                setExportingZip(true);
                try {
                  const zipBlob = await exportFullBackupZip();
                  downloadBlob(
                    zipBlob,
                    `placepilot-backup-${new Date().toISOString().slice(0, 10)}.zip`,
                  );
                  toast.success('Full ZIP backup downloaded');
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Backup failed');
                } finally {
                  setExportingZip(false);
                }
              }}
            >
              <Download className="h-4 w-4" />
              {exportingZip ? 'Building Backup...' : 'Download Full ZIP Backup'}
            </Button>
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <p className="text-xs font-medium text-secondary-foreground">
              Restore from PlacePilot Backup ZIP
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Input
                type="file"
                accept=".zip"
                className="max-w-sm"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setRestoreSummary(null);
                  try {
                    const preview = await previewBackupZip(f);
                    setBackupFile(f);
                    setBackupPreview(preview);
                    toast.success('Backup archive validated');
                  } catch (err) {
                    setBackupFile(null);
                    setBackupPreview(null);
                    toast.error(err instanceof Error ? err.message : 'Invalid backup ZIP');
                  }
                }}
              />
              {backupPreview && backupFile && (
                <Button size="sm" onClick={() => setRestoreConfirmOpen(true)}>
                  Restore Backup
                </Button>
              )}
            </div>

            {backupPreview && (
              <div className="rounded-md border border-border bg-elevated/50 p-3 text-xs space-y-1">
                <p className="font-medium text-foreground">
                  PlacePilot Backup v{backupPreview.manifest.schema_version} (
                  {backupPreview.fileCount} files)
                </p>
                <p className="text-muted-foreground">
                  Exported: {backupPreview.manifest.exported_at} • Applications:{' '}
                  {backupPreview.manifest.tables.applications ?? 0}
                </p>
              </div>
            )}

            {restoreSummary && (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1">
                <p className="font-medium text-emerald-400">
                  Restore completed: {restoreSummary.restoredRows} records,{' '}
                  {restoreSummary.restoredFiles} files restored.
                </p>
                {restoreSummary.errors.map((err, i) => (
                  <p key={i} className="text-red-400">
                    {err}
                  </p>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Archive & Trash Recovery */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Archived Applications ({archivedApps.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {archivedApps.length === 0 ? (
              <p className="text-xs text-muted-foreground">No archived applications.</p>
            ) : (
              <ul className="divide-y divide-border">
                {archivedApps.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="truncate">
                      {a.company?.name} — {a.job_title}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1"
                      onClick={async () => {
                        if (!user) return;
                        await restoreArchivedApplication(a.id, user.id);
                        void qc.invalidateQueries({ queryKey: ['applications'] });
                        toast.success('Application restored from Archive');
                      }}
                    >
                      <RotateCcw className="h-3 w-3" /> Restore
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="inline-flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-red-400" />
              Trash ({deletedApps.length})
            </CardTitle>
            {deletedApps.length > 0 && (
              <Button
                size="sm"
                variant="destructive"
                className="h-7 text-xs"
                onClick={() => setEmptyTrashOpen(true)}
              >
                Empty Trash
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {deletedApps.length === 0 ? (
              <p className="text-xs text-muted-foreground">Trash is empty.</p>
            ) : (
              <ul className="divide-y divide-border">
                {deletedApps.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="truncate">
                      {a.company?.name} — {a.job_title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        onClick={async () => {
                          await restoreDeletedApplication(a.id);
                          void qc.invalidateQueries({ queryKey: ['applications'] });
                          toast.success('Application recovered from Trash');
                        }}
                      >
                        <RotateCcw className="h-3 w-3" /> Recover
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-red-400 hover:text-red-400"
                        onClick={() => setPurgeTargetId(a.id)}
                        aria-label="Delete permanently"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <CsvImportDialog open={csvImportOpen} onOpenChange={setCsvImportOpen} />

      <ConfirmDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
        title="Restore from Backup ZIP?"
        description="Existing records with matching IDs will be preserved without overwriting. Missing records and private files will be restored to your account."
        confirmLabel="Start Restore"
        loading={restoring}
        onConfirm={async () => {
          if (!backupFile || !user) return;
          setRestoring(true);
          try {
            const summary = await executeBackupRestore(backupFile, user.id);
            setRestoreSummary(summary);
            void qc.invalidateQueries();
            toast.success('Backup restore complete');
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Restore failed');
          } finally {
            setRestoring(false);
            setRestoreConfirmOpen(false);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(purgeTargetId)}
        onOpenChange={(o) => !o && setPurgeTargetId(null)}
        title="Permanently delete application?"
        description="This permanently removes the application and its attachments. Shared resumes in Resume Vault are preserved."
        confirmLabel="Delete Permanently"
        destructive
        loading={purging}
        onConfirm={async () => {
          if (!purgeTargetId) return;
          setPurging(true);
          try {
            await permanentlyDeleteApplication(purgeTargetId);
            void qc.invalidateQueries({ queryKey: ['applications'] });
            toast.success('Application permanently deleted');
          } finally {
            setPurging(false);
            setPurgeTargetId(null);
          }
        }}
      />

      <ConfirmDialog
        open={emptyTrashOpen}
        onOpenChange={setEmptyTrashOpen}
        title={`Empty Trash (${deletedApps.length} applications)?`}
        description="All deleted applications and their attachments will be permanently removed. Shared resumes in Resume Vault are preserved."
        confirmLabel="Empty Trash"
        destructive
        loading={purging}
        onConfirm={async () => {
          setPurging(true);
          try {
            await emptyTrash(deletedApps.map((d) => d.id));
            void qc.invalidateQueries({ queryKey: ['applications'] });
            toast.success('Trash emptied');
          } finally {
            setPurging(false);
            setEmptyTrashOpen(false);
          }
        }}
      />
    </div>
  );
}
