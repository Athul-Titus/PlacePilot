import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { useApplications } from '@/hooks/useApplications';
import { createApplication } from '@/services/applications';
import { CSV_TEMPLATE_HEADERS, validateCsvRow } from '@/lib/csv';
import { findDuplicateApplications } from '@/utils/normalise';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface CsvImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CsvImportDialog({ open, onOpenChange }: CsvImportDialogProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: existingApps = [] } = useApplications({ includeArchived: true });

  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<{
    imported: number;
    skippedDuplicates: number;
    errors: string[];
  } | null>(null);

  const handleFile = (file: File) => {
    setSummary(null);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const cols = res.meta.fields ?? [];
        setHeaders(cols);
        setRows(res.data);
        const initialMap: Record<string, string> = {};
        for (const field of CSV_TEMPLATE_HEADERS) {
          const found = cols.find((c) => c.toLowerCase().trim() === field);
          if (found) initialMap[field] = found;
        }
        setMapping(initialMap);
      },
      error: (err) => toast.error(err.message),
    });
  };

  const previewRows = useMemo(() => {
    return rows.slice(0, 5).map((raw, idx) => {
      const check = validateCsvRow(raw, idx + 2, mapping);
      if (!check.valid) {
        return { idx: idx + 2, valid: false as const, error: check.error };
      }
      const dups = findDuplicateApplications(
        {
          companyName: check.data.companyName,
          jobTitle: check.data.jobTitle,
          jobId: check.data.jobId,
          jobUrl: check.data.jobUrl,
        },
        existingApps,
      );
      return {
        idx: idx + 2,
        valid: true as const,
        data: check.data,
        isDuplicate: dups.length > 0,
      };
    });
  }, [rows, mapping, existingApps]);

  const handleImport = async () => {
    if (!user) return;
    setImporting(true);
    let imported = 0;
    let skippedDuplicates = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const check = validateCsvRow(rows[i], i + 2, mapping);
      if (!check.valid) {
        errors.push(check.error);
        continue;
      }

      if (skipDuplicates) {
        const dups = findDuplicateApplications(
          {
            companyName: check.data.companyName,
            jobTitle: check.data.jobTitle,
            jobId: check.data.jobId,
            jobUrl: check.data.jobUrl,
          },
          existingApps,
        );
        if (dups.length > 0) {
          skippedDuplicates++;
          continue;
        }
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
        errors.push(`Row ${i + 2}: ${err instanceof Error ? err.message : 'Insert failed'}`);
      }
    }

    setImporting(false);
    setSummary({ imported, skippedDuplicates, errors });
    void qc.invalidateQueries({ queryKey: ['applications'] });
    toast.success(`Imported ${imported} applications`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Applications from CSV</DialogTitle>
          <DialogDescription>
            Map your CSV columns, preview validation &amp; duplicate checks, and import safely.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-elevated/40 p-6 text-sm hover:bg-hover/40">
            <Upload className="h-4 w-4 text-accent-accessible" />
            <span>{rows.length > 0 ? `Loaded ${rows.length} rows — click to replace` : 'Choose CSV file'}</span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
          </label>

          {headers.length > 0 && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">Column Mapping</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(['company_name', 'job_role', 'campus_type', 'status', 'applied_date', 'job_url', 'location', 'priority'] as const).map(
                    (field) => (
                      <div key={field} className="space-y-1">
                        <label className="text-[11px] font-mono text-secondary-foreground">
                          {field}
                          {(field === 'company_name' || field === 'job_role') && ' *'}
                        </label>
                        <select
                          value={mapping[field] ?? ''}
                          onChange={(e) =>
                            setMapping((prev) => ({ ...prev, [field]: e.target.value }))
                          }
                          className="flex h-8 w-full rounded border border-border bg-background px-2 text-xs"
                        >
                          <option value="">(Skip / Default)</option>
                          {headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    ),
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  Preview (first {previewRows.length} rows)
                </p>
                <div className="overflow-x-auto rounded-md border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-elevated/60 text-secondary-foreground">
                      <tr>
                        <th className="px-2.5 py-2">Row</th>
                        <th className="px-2.5 py-2">Company</th>
                        <th className="px-2.5 py-2">Role</th>
                        <th className="px-2.5 py-2">Status</th>
                        <th className="px-2.5 py-2">Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {previewRows.map((r) => (
                        <tr key={r.idx}>
                          <td className="px-2.5 py-2 font-mono">{r.idx}</td>
                          {r.valid ? (
                            <>
                              <td className="px-2.5 py-2">{r.data.companyName}</td>
                              <td className="px-2.5 py-2">{r.data.jobTitle}</td>
                              <td className="px-2.5 py-2">{r.data.status}</td>
                              <td className="px-2.5 py-2">
                                {r.isDuplicate ? (
                                  <span className="inline-flex items-center gap-1 text-amber-400">
                                    <AlertTriangle className="h-3 w-3" /> Duplicate
                                  </span>
                                ) : (
                                  <span className="text-emerald-400">Ready</span>
                                )}
                              </td>
                            </>
                          ) : (
                            <td colSpan={4} className="px-2.5 py-2 text-red-400">
                              {r.error}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="rounded border-border"
                />
                <span>Skip rows that match existing applications (recommended)</span>
              </label>
            </>
          )}

          {summary && (
            <div className="rounded-md border border-border bg-elevated/60 p-3 text-xs space-y-1">
              <p className="font-medium text-foreground">
                Imported: {summary.imported} • Skipped Duplicates: {summary.skippedDuplicates} •
                Errors: {summary.errors.length}
              </p>
              {summary.errors.slice(0, 8).map((err, i) => (
                <p key={i} className="text-red-400">
                  {err}
                </p>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            disabled={rows.length === 0 || importing}
            onClick={() => void handleImport()}
          >
            {importing ? 'Importing...' : `Import ${rows.length} Rows`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
