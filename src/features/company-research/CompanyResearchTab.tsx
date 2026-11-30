import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDebouncedAutosave } from '@/hooks/useDebouncedAutosave';
import {
  getCompanyResearch,
  upsertCompanyResearch,
  type ResearchLink,
} from '@/services/companyResearch';
import { RichTextEditor } from '@/components/forms/RichTextEditor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function CompanyResearchTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: research, isLoading } = useQuery({
    queryKey: ['company-research', applicationId],
    queryFn: () => getCompanyResearch(applicationId),
  });

  const [researchContent, setResearchContent] = useState('');
  const [products, setProducts] = useState('');
  const [culture, setCulture] = useState('');
  const [values, setValues] = useState('');
  const [competitors, setCompetitors] = useState('');
  const [recentDev, setRecentDev] = useState('');
  const [reasons, setReasons] = useState('');
  const [questions, setQuestions] = useState('');
  const [links, setLinks] = useState<ResearchLink[]>([]);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  useEffect(() => {
    if (!research) return;
    setResearchContent(research.research_content ?? '');
    setProducts(research.products_services ?? '');
    setCulture(research.company_culture ?? '');
    setValues(research.company_values ?? '');
    setCompetitors(research.competitors ?? '');
    setRecentDev(research.recent_developments ?? '');
    setReasons(research.reasons_for_applying ?? '');
    setQuestions(research.interviewer_questions ?? '');
    setLinks(Array.isArray(research.research_links) ? research.research_links : []);
  }, [research]);

  const { status, lastSavedAt, triggerSave } = useDebouncedAutosave<string>(async (html) => {
    if (!user) return;
    await upsertCompanyResearch(user.id, applicationId, { research_content: html });
    void qc.invalidateQueries({ queryKey: ['company-research', applicationId] });
  });

  const saveFields = useMutation({
    mutationFn: (overrideLinks?: ResearchLink[]) =>
      upsertCompanyResearch(user!.id, applicationId, {
        products_services: products.trim() || null,
        company_culture: culture.trim() || null,
        company_values: values.trim() || null,
        competitors: competitors.trim() || null,
        recent_developments: recentDev.trim() || null,
        reasons_for_applying: reasons.trim() || null,
        interviewer_questions: questions.trim() || null,
        research_links: overrideLinks ?? links,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['company-research', applicationId] });
      toast.success('Company research saved');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Save failed'),
  });

  const addLink = () => {
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) return;
    const next = [...links, { label: newLinkLabel.trim(), url: newLinkUrl.trim() }];
    setLinks(next);
    setNewLinkLabel('');
    setNewLinkUrl('');
    saveFields.mutate(next);
  };

  const removeLink = (idx: number) => {
    const next = links.filter((_, i) => i !== idx);
    setLinks(next);
    saveFields.mutate(next);
  };

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading company research...</p>;
  }

  return (
    <div className="space-y-5">
      <RichTextEditor
        label="Company Overview & Research Notes"
        value={researchContent}
        onChange={(html) => {
          setResearchContent(html);
          triggerSave(html);
        }}
        placeholder="Document company overview, business model, engineering blog insights..."
        saveStatus={status}
        lastUpdated={lastSavedAt ?? research?.updated_at}
        minHeightClass="min-h-[240px]"
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Structured Research</CardTitle>
          <Button size="sm" onClick={() => saveFields.mutate(undefined)} disabled={saveFields.isPending}>
            {saveFields.isPending ? 'Saving...' : 'Save Research'}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Products &amp; Services
            </label>
            <textarea
              rows={3}
              value={products}
              onChange={(e) => setProducts(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Company Culture</label>
            <textarea
              rows={3}
              value={culture}
              onChange={(e) => setCulture(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Company Values</label>
            <Input value={values} onChange={(e) => setValues(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">Competitors</label>
            <Input value={competitors} onChange={(e) => setCompetitors(e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium text-secondary-foreground">
              Recent Developments
            </label>
            <textarea
              rows={2}
              value={recentDev}
              onChange={(e) => setRecentDev(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Reasons for Applying
            </label>
            <textarea
              rows={3}
              value={reasons}
              onChange={(e) => setReasons(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-secondary-foreground">
              Questions to Ask the Interviewer
            </label>
            <textarea
              rows={3}
              value={questions}
              onChange={(e) => setQuestions(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Saved Research Links</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Label (e.g. Engineering Blog)"
              value={newLinkLabel}
              onChange={(e) => setNewLinkLabel(e.target.value)}
              className="sm:w-48"
            />
            <Input
              placeholder="https://..."
              type="url"
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              className="flex-1 min-w-[200px]"
            />
            <Button type="button" size="sm" onClick={addLink}>
              <Plus className="h-4 w-4 mr-1" />
              Add Link
            </Button>
          </div>
          {links.length > 0 && (
            <ul className="divide-y divide-border">
              {links.map((l, idx) => (
                <li key={`${l.url}-${idx}`} className="flex items-center justify-between py-2 text-sm">
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-accent-accessible hover:underline"
                  >
                    {l.label} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-red-400 hover:text-red-400"
                    onClick={() => removeLink(idx)}
                    aria-label="Remove link"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
