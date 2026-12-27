import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { GraduationCap, Plus, Trash2, CheckCircle2, Circle, Clock } from 'lucide-react';
import { api } from '../../services/api';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { FormField, Input } from '../../components/ui/FormField';
import { EmptyState } from '../../components/ui/EmptyState';

function formatCountdown(examDate) {
  const diff = new Date(examDate).getTime() - Date.now();
  if (diff <= 0) return 'Exam date passed';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return `${days}d ${hours}h ${mins}m remaining`;
}

export function ExamsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', examDate: '', targetMarks: 100, topicsText: '' });

  const examsQuery = useQuery({
    queryKey: ['exams'],
    queryFn: async () => (await api.get('/exams')).data.data.exams,
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const topics = data.topicsText
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((title) => ({ title, completed: false }));
      return api.post('/exams', {
        name: data.name,
        examDate: new Date(data.examDate).toISOString(),
        targetMarks: Number(data.targetMarks) || 100,
        topics,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      setModalOpen(false);
      setForm({ name: '', examDate: '', targetMarks: 100, topicsText: '' });
      addToast({ type: 'success', title: 'Exam added' });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Could not add exam',
        description: err.response?.data?.message || 'Check your input',
      });
    },
  });

  const toggleTopicMutation = useMutation({
    mutationFn: async ({ examId, topicId }) =>
      api.patch(`/exams/${examId}/topics/${topicId}/toggle`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exams'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => api.delete(`/exams/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      addToast({ type: 'info', title: 'Exam deleted' });
    },
  });

  const exams = examsQuery.data || [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Exams & Syllabus</h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Track upcoming exam countdowns and syllabus topic completion.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Exam
        </Button>
      </div>

      {exams.length === 0 ? (
        <Card>
          <EmptyState
            icon={GraduationCap}
            title="No upcoming exams"
            description="Add an exam with syllabus topics to track your countdown and preparation progress."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add First Exam
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {exams.map((exam) => (
            <Card key={exam.id} className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-semibold">{exam.name}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-sage-600 dark:text-sage-300">
                    <Clock className="h-3.5 w-3.5" />
                    {formatCountdown(exam.examDate)}
                  </p>
                </div>
                <button
                  onClick={() => deleteMutation.mutate(exam.id)}
                  aria-label="Delete exam"
                  className="text-ink-muted hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-ink-muted dark:text-ink-darkMuted">
                  <span>
                    Syllabus: {exam.completedTopics} / {exam.totalTopics} topics
                  </span>
                  <span>{exam.progressPercent}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted dark:bg-surface-darkMuted">
                  <div
                    className="h-full rounded-full bg-sage-600 transition-all"
                    style={{ width: `${exam.progressPercent}%` }}
                  />
                </div>
              </div>

              {exam.topics.length > 0 && (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pt-1">
                  {exam.topics.map((t) => (
                    <button
                      key={t.id}
                      onClick={() =>
                        toggleTopicMutation.mutate({ examId: exam.id, topicId: t.id })
                      }
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-sm hover:bg-surface-muted dark:hover:bg-surface-darkMuted"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-sage-600" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-ink-muted" />
                      )}
                      <span className={t.completed ? 'line-through opacity-60' : ''}>
                        {t.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Exam">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate(form);
          }}
          className="space-y-4"
        >
          <FormField label="Exam name" htmlFor="exam-name">
            <Input
              id="exam-name"
              required
              placeholder="e.g. Data Structures Final"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Exam date & time" htmlFor="exam-date">
              <Input
                id="exam-date"
                type="datetime-local"
                required
                value={form.examDate}
                onChange={(e) => setForm({ ...form, examDate: e.target.value })}
              />
            </FormField>
            <FormField label="Target marks" htmlFor="exam-marks">
              <Input
                id="exam-marks"
                type="number"
                min={0}
                value={form.targetMarks}
                onChange={(e) => setForm({ ...form, targetMarks: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Syllabus topics (one per line)" htmlFor="exam-topics">
            <textarea
              id="exam-topics"
              rows={4}
              placeholder="Trees & Graphs&#10;Dynamic Programming&#10;Sorting Algorithms"
              className="input-base"
              value={form.topicsText}
              onChange={(e) => setForm({ ...form, topicsText: e.target.value })}
            />
          </FormField>
          <Button type="submit" disabled={createMutation.isPending} className="w-full">
            Save Exam
          </Button>
        </form>
      </Modal>
    </div>
  );
}
