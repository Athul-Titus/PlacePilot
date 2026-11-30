import { useState } from 'react';
import Papa from 'papaparse';
import { useQueryClient } from '@tanstack/react-query';
import { Download, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/app/ThemeProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { useApplications } from '@/hooks/useApplications';
import {
  createApplication,
  restoreArchivedApplication,
  restoreDeletedApplication,
} from '@/services/applications';
import { buildApplicationsCsv, buildCsvTemplate, validateCsvRow } from '@/lib/csv';
import { exportFullBackupZip, previewBackupZip, type BackupManifest } from '@/lib/zipBackup';
import { PageHeader } from '@/components/common/PageHeader';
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

  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [exportingZip, setExportingZip] = useState(false);
  const [backupPreview, setBackupPreview] = useState<{
    manifest: BackupManifest;
    fileCount: number;
  } | null>(null);

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvImport = async (file: File) => {
    if (!user) return;
    setImporting(true);
    setImportErrors([]);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const errors: string[] = [];
        let imported = 0;

        for (let i = 0; i < results.data.length; i++) {
          const check = validateCsvRow(results.data[i], i + 2, {});
          if (!check.valid) {
            errors.push(check.error);
            continue;
          }
          try {
            await createApplication({
              userId: user.id,
              companyName: check.data.companyName,
              jobTitle: check.data.jobTitle,
              campusType: check.data.campusType,
              appliedDate: check.data.appliedDate,
              status: check.data.status,
              jobUrl: check.data.jobUrl,
              jobId: check.data.jobId,
              location: check.data.location,
              employmentType: check.data.employmentType,
              priority: check.data.priority,
              fullDescription: check.data.jobDescription,
            });
            imported++;
          } catch (err) {
            errors.push(
              `Row ${i + 2}: ${err instanceof Error ? err.message : 'Failed to insert'}`,
            );
          }
        }

        setImportErrors(errors);
        setImporting(false);
        void qc.invalidateQueries({ queryKey: ['applications'] });
        toast.success(`Imported ${imported} applications${errors.length ? ` (${errors.length} skipped)` : ''}`);
      },
      error: (err) => {
        setImporting(false);
        toast.error(err.message);
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Account security, appearance, CSV import/export, full ZIP backup, and recovery."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Profile & Security */}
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

        {/* Appearance */}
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

      {/* Data Management: CSV Import/Export & Full ZIP Backup */}
      <Card>
        <CardHeader>
          <CardTitle>Import, Export &amp; Full Backup</CardTitle>
          <CardDescription>
            Export formula-safe CSVs, import from template, or download a complete ZIP backup of all
            tables and private files.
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

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-hover">
              <Upload className="h-4 w-4" />
              <span>{importing ? 'Importing...' : 'Import CSV'}</span>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleCsvImport(f);
                  e.target.value = '';
                }}
              />
            </label>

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

          {importErrors.length > 0 && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400 space-y-1">
              <p className="font-medium">CSV Import Row Errors:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {importErrors.slice(0, 10).map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-border pt-4 space-y-2">
            <p className="text-xs font-medium text-secondary-foreground">
              Validate / Preview Backup ZIP
            </p>
            <Input
              type="file"
              accept=".zip"
              className="max-w-sm"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const preview = await previewBackupZip(f);
                  setBackupPreview(preview);
                  toast.success('Backup archive validated');
                } catch (err) {
                  setBackupPreview(null);
                  toast.error(err instanceof Error ? err.message : 'Invalid backup ZIP');
                }
              }}
            />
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
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-red-400" />
              Trash ({deletedApps.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {deletedApps.length === 0 ? (
              <p className="text-xs text-muted-foreground">Trash is empty.</p>
            ) : (
              <ul className="divide-y divide-border">
                {deletedApps.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="truncate">
                      {a.company?.name} — {a.job_title}
                    </span>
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
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
