import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { listSelectionRounds } from '@/services/selectionRounds';
import {
  DIFFICULTY_LEVELS,
  createInterviewExperience,
  deleteInterviewExperience,
  listInterviewExperiences,
  type DifficultyLevel,
} from '@/services/interviewExperiences';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/common/EmptyState';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function InterviewExperienceTab({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [roundId, setRoundId] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewType, setInterviewType] = useState('Technical Interview');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [rating, setRating] = useState('4');
  const [questionsAsked, setQuestionsAsked] = useState('');
  const [codingQuestions, setCodingQuestions] = useState('');
  const [concepts, setConcepts] = useState('');
  const [whatWentWell, setWhatWentWell] = useState('');
  const [whatWentWrong, setWhatWentWrong] = useState('');
  const [improvements, setImprovements] = useState('');

  const { data: experiences = [], isLoading } = useQuery({
    queryKey: ['interview-experiences', applicationId],
    queryFn: () => listInterviewExperiences(applicationId),
  });

  const { data: rounds = [] } = useQuery({
    queryKey: ['selection-rounds', applicationId],
    queryFn: () => listSelectionRounds(applicationId),
  });

  const createMut = useMutation({
    mutationFn: () =>
      createInterviewExperience(user!.id, applicationId, {
        round_id: roundId || null,
        interview_date: interviewDate || null,
        interview_type: interviewType.trim() || null,
        difficulty,
        rating: rating ? Number(rating) : null,
        questions_asked: questionsAsked.trim() || null,
        coding_questions: codingQuestions.trim() || null,
        technical_concepts: concepts.trim() || null,
        strengths: whatWentWell.trim() || null,
        weaknesses: whatWentWrong.trim() || null,
        improvement_notes: improvements.trim() || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['interview-experiences', applicationId] });
      setModalOpen(false);
      setQuestionsAsked('');
      setCodingQuestions('');
      setConcepts('');
      setWhatWentWell('');
      setWhatWentWrong('');
      setImprovements('');
      toast.success('Interview experience recorded');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Save failed'),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading experiences...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Interview Experiences</h2>
          <p className="text-xs text-secondary-foreground">
            Preserve questions asked, coding problems, and reflections for future interviews.
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Experience
        </Button>
      </div>

      {experiences.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No interview experiences logged"
          description="Record questions asked, coding problems, and lessons learned after each round."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Record Experience
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {experiences.map((exp) => (
            <Card key={exp.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{exp.interview_type || 'Interview'}</CardTitle>
                      {exp.difficulty && (
                        <span className="rounded border border-border bg-elevated px-2 py-0.5 text-xs text-secondary-foreground">
                          {exp.difficulty}
                        </span>
                      )}
                      {exp.rating && (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-amber-400" /> {exp.rating}/5
                        </span>
                      )}
                    </div>
                    {exp.interview_date && (
                      <p className="mt-1 text-xs font-mono text-muted-foreground">
                        {exp.interview_date}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-red-400 hover:text-red-400"
                    onClick={async () => {
                      await deleteInterviewExperience(exp.id);
                      void qc.invalidateQueries({ queryKey: ['interview-experiences', applicationId] });
                      toast.success('Experience deleted');
                    }}
                    aria-label="Delete experience"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-secondary-foreground">
                {exp.questions_asked && (
                  <div>
                    <p className="text-xs font-semibold text-foreground">Questions Asked</p>
                    <p className="whitespace-pre-wrap">{exp.questions_asked}</p>
                  </div>
                )}
                {exp.coding_questions && (
                  <div>
                    <p className="text-xs font-semibold text-foreground">Coding Questions</p>
                    <p className="whitespace-pre-wrap">{exp.coding_questions}</p>
                  </div>
                )}
                {exp.technical_concepts && (
                  <div>
                    <p className="text-xs font-semibold text-foreground">Concepts Discussed</p>
                    <p>{exp.technical_concepts}</p>
                  </div>
                )}
                {(exp.strengths || exp.weaknesses || exp.improvement_notes) && (
                  <div className="grid gap-2 pt-1 sm:grid-cols-3 text-xs">
                    {exp.strengths && (
                      <div className="rounded border border-border bg-elevated/50 p-2">
                        <span className="font-semibold text-emerald-400">Went Well:</span>{' '}
                        {exp.strengths}
                      </div>
                    )}
                    {exp.weaknesses && (
                      <div className="rounded border border-border bg-elevated/50 p-2">
                        <span className="font-semibold text-red-400">Went Wrong:</span>{' '}
                        {exp.weaknesses}
                      </div>
                    )}
                    {exp.improvement_notes && (
                      <div className="rounded border border-border bg-elevated/50 p-2">
                        <span className="font-semibold text-amber-400">To Improve:</span>{' '}
                        {exp.improvement_notes}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record Interview Experience</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Type (Technical / HR / Coding)"
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value)}
              />
              <Input
                type="date"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
              />
              <select
                value={roundId}
                onChange={(e) => setRoundId(e.target.value)}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                <option value="">Link to Round (Optional)</option>
                {rounds.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.round_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                {DIFFICULTY_LEVELS.map((d) => (
                  <option key={d} value={d}>
                    Difficulty: {d}
                  </option>
                ))}
              </select>
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    Self Rating: {n} / 5
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              placeholder="Questions asked..."
              value={questionsAsked}
              onChange={(e) => setQuestionsAsked(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Coding questions..."
              value={codingQuestions}
              onChange={(e) => setCodingQuestions(e.target.value)}
              className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <Input
              placeholder="Technical concepts discussed (e.g. Indexing, React Reconciliation, OS)"
              value={concepts}
              onChange={(e) => setConcepts(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <textarea
                rows={2}
                placeholder="What went well..."
                value={whatWentWell}
                onChange={(e) => setWhatWentWell(e.target.value)}
                className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="What went wrong..."
                value={whatWentWrong}
                onChange={(e) => setWhatWentWrong(e.target.value)}
                className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Areas to improve..."
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                className="flex w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button disabled={createMut.isPending} onClick={() => createMut.mutate()}>
              {createMut.isPending ? 'Saving...' : 'Save Experience'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
