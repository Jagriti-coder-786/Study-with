import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, CheckCircle2, Circle, BookOpen, CalendarDays, Target } from 'lucide-react';
import { api } from '../../services/api';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { FormField, Input } from '../../components/ui/FormField';
import { EmptyState } from '../../components/ui/EmptyState';

export function PlannerPage() {
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('tasks');
  const [bucket, setBucket] = useState('all');
  const [search, setSearch] = useState('');

  const [subjectModal, setSubjectModal] = useState(false);
  const [subjectForm, setSubjectForm] = useState({ name: '', color: '#538262', targetMinutes: 600 });

  const [taskModal, setTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    subjectId: '',
    priority: 'medium',
    dueDate: '',
    estimatedMinutes: 30,
  });

  const subjectsQuery = useQuery({
    queryKey: ['subjects'],
    queryFn: async () => (await api.get('/subjects')).data.data.subjects,
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', bucket, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (bucket !== 'all') params.set('bucket', bucket);
      if (search.trim()) params.set('search', search.trim());
      return (await api.get(`/tasks?${params.toString()}`)).data.data.tasks;
    },
  });

  const goalsProgressQuery = useQuery({
    queryKey: ['goals', 'progress'],
    queryFn: async () => (await api.get('/goals/progress')).data.data,
  });

  const createSubjectMutation = useMutation({
    mutationFn: async (data) => api.post('/subjects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setSubjectModal(false);
      setSubjectForm({ name: '', color: '#538262', targetMinutes: 600 });
      addToast({ type: 'success', title: 'Subject created' });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Could not create subject',
        description: err.response?.data?.message || 'Check your input',
      });
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (id) => api.delete(`/subjects/${id}?force=true`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      addToast({ type: 'info', title: 'Subject deleted' });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data) =>
      api.post('/tasks', {
        ...data,
        subjectId: data.subjectId || null,
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setTaskModal(false);
      setTaskForm({ title: '', subjectId: '', priority: 'medium', dueDate: '', estimatedMinutes: 30 });
      addToast({ type: 'success', title: 'Task created' });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Could not create task',
        description: err.response?.data?.message || 'Check your input',
      });
    },
  });

  const toggleTaskMutation = useMutation({
    mutationFn: async (id) => api.patch(`/tasks/${id}/complete`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      addToast({ type: 'info', title: 'Task deleted' });
    },
  });

  const subjects = subjectsQuery.data || [];
  const tasks = tasksQuery.data || [];
  const progress = goalsProgressQuery.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Study Planner</h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Organize subjects, tasks, and daily/weekly study goals.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setSubjectModal(true)}>
            <Plus className="h-4 w-4" />
            New Subject
          </Button>
          <Button onClick={() => setTaskModal(true)}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-3 dark:border-border-dark">
        {[
          { id: 'tasks', label: 'Tasks', icon: CalendarDays },
          { id: 'subjects', label: 'Subjects', icon: BookOpen },
          { id: 'goals', label: 'Goals', icon: Target },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'bg-sage-600 text-white'
                : 'text-ink-muted hover:bg-surface-muted dark:text-ink-darkMuted dark:hover:bg-surface-darkMuted'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['all', 'today', 'upcoming', 'overdue', 'completed'].map((b) => (
                <button
                  key={b}
                  onClick={() => setBucket(b)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                    bucket === b
                      ? 'bg-sage-100 text-sage-700 dark:bg-sage-700/30 dark:text-sage-200'
                      : 'bg-surface-muted text-ink-muted dark:bg-surface-darkMuted dark:text-ink-darkMuted'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <Input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-64"
            />
          </div>

          <Card>
            {tasks.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No tasks found"
                description="Create a study task to start organizing your schedule."
              />
            ) : (
              <div className="divide-y divide-border dark:divide-border-dark">
                {tasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleTaskMutation.mutate(task.id)}
                        aria-label="Toggle task completion"
                        className="text-sage-600 hover:text-sage-700"
                      >
                        {task.status === 'completed' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            task.status === 'completed' ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
                          Priority: {task.priority}
                          {task.dueDate ? ` • Due ${new Date(task.dueDate).toLocaleDateString()}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteTaskMutation.mutate(task.id)}
                      aria-label="Delete task"
                      className="rounded-lg p-1.5 text-ink-muted hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'subjects' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3">
              <EmptyState
                icon={BookOpen}
                title="No subjects yet"
                description="Add your courses or topics to track study hours per subject."
              />
            </div>
          ) : (
            subjects.map((s) => (
              <Card key={s.id} className="flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <h3 className="font-semibold">{s.name}</h3>
                  </div>
                  <button
                    onClick={() => deleteSubjectMutation.mutate(s.id)}
                    aria-label="Delete subject"
                    className="text-ink-muted hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
                  {s.completedMinutes} min completed
                  {s.targetMinutes > 0 ? ` / ${s.targetMinutes} min target` : ''}
                </p>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'goals' && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <h3 className="text-base font-semibold">Daily Study Goal</h3>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {progress?.daily?.actualMinutes ?? 0} / {progress?.daily?.targetMinutes ?? 120} min
            </p>
            <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
              {progress?.daily?.remainingMinutes ?? 0} minutes remaining today
            </p>
          </Card>

          <Card>
            <h3 className="text-base font-semibold">Weekly Study Goal</h3>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {progress?.weekly?.actualMinutes ?? 0} / {progress?.weekly?.targetMinutes ?? 600} min
            </p>
            <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
              {progress?.weekly?.remainingMinutes ?? 0} minutes remaining this week
            </p>
          </Card>
        </div>
      )}

      {/* Create Subject Modal */}
      <Modal open={subjectModal} onClose={() => setSubjectModal(false)} title="Create Subject">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createSubjectMutation.mutate(subjectForm);
          }}
          className="space-y-4"
        >
          <FormField label="Subject name" htmlFor="subj-name">
            <Input
              id="subj-name"
              required
              value={subjectForm.name}
              onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
            />
          </FormField>
          <FormField label="Color" htmlFor="subj-color">
            <Input
              id="subj-color"
              type="color"
              value={subjectForm.color}
              onChange={(e) => setSubjectForm({ ...subjectForm, color: e.target.value })}
            />
          </FormField>
          <Button type="submit" disabled={createSubjectMutation.isPending} className="w-full">
            Save Subject
          </Button>
        </form>
      </Modal>

      {/* Create Task Modal */}
      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Create Task">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTaskMutation.mutate(taskForm);
          }}
          className="space-y-4"
        >
          <FormField label="Task title" htmlFor="task-title">
            <Input
              id="task-title"
              required
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
            />
          </FormField>
          <FormField label="Subject" htmlFor="task-subj">
            <select
              id="task-subj"
              className="input-base"
              value={taskForm.subjectId}
              onChange={(e) => setTaskForm({ ...taskForm, subjectId: e.target.value })}
            >
              <option value="">None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Priority" htmlFor="task-prio">
              <select
                id="task-prio"
                className="input-base"
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </FormField>
            <FormField label="Due date" htmlFor="task-due">
              <Input
                id="task-due"
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
              />
            </FormField>
          </div>
          <Button type="submit" disabled={createTaskMutation.isPending} className="w-full">
            Save Task
          </Button>
        </form>
      </Modal>
    </div>
  );
}
