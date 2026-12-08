'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth';
import TaskList from './TaskList';
import TaskModal from './TaskModal';
import DeleteModal from './DeleteModal';
import type { Task, FilterType } from './types';

export default function Dashboard() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<FilterType>('today');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string; email: string; timezone: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const limit = 50;

  const loadTasks = useCallback(async (f: FilterType, p: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks?filter=${f}&page=${p}&limit=${limit}`);
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setTasks(data.tasks || []);
      setTotal(data.total || 0);
      setError(null);
      setConflictError(null);
    } catch (err) {
      setError('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [router, limit]);

  useEffect(() => {
    loadTasks(filter, page);
  }, [filter, page, loadTasks]);

  useEffect(() => {
    const loadSession = async () => {
      try {
        const s = await getAuthSession();
        if (s && s.user) {
          setUser({
            id: (s as unknown as { userId?: string }).userId || '',
            email: s.user.email || '',
            timezone: (s.user as unknown as { timezone?: string | null }).timezone || null,
          });
        } else {
          router.push('/login');
        }
      } catch {
        router.push('/login');
      }
    };
    loadSession();
  }, [router]);

  const handleToggleComplete = async (task: Task) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isCompleted: !task.isCompleted,
          version: task.version,
        }),
      });
      if (res.status === 409) {
        setConflictError('This task was changed elsewhere. Please reload.');
        loadTasks(filter, page);
        return;
      }
      if (res.status === 204 || res.ok) {
        const updated = task.isCompleted
          ? { ...task, isCompleted: true, completedAt: new Date().toISOString() }
          : { ...task, isCompleted: false, completedAt: null };
        setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      }
    } catch (err) {
      setError('Failed to update task');
    }
  };

  const handleSaveTask = async (data: { title: string; description?: string; dueDate?: string; priority?: 'low' | 'medium' | 'high'; isCompleted?: boolean; version?: number }) => {
    try {
      let res: Response;
      if (editingTask) {
        res = await fetch(`/api/tasks/${editingTask.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...data, version: editingTask.version }),
        });
        if (res.status === 409) {
          setConflictError('Version conflict. Please reload and try again.');
          loadTasks(filter, page);
          return;
        }
        if (!res.ok) throw new Error('Failed to update task');
        const updated = await res.json();
        setTasks(prev => prev.map(t => t.id === editingTask.id ? updated : t));
      } else {
        res = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Failed to create task');
        const newTask = await res.json();
        setTasks(prev => [newTask, ...prev]);
        setTotal(prev => prev + 1);
      }
      setShowTaskModal(false);
      setEditingTask(null);
      setError(null);
    } catch (err) {
      setError('Failed to save task');
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/tasks/${deletingTask?.id}`, { method: 'DELETE' });
      if (res.ok || res.status === 204) {
        setTasks(prev => prev.filter(t => t.id !== deletingTask?.id));
        setTotal(prev => prev - 1);
        setShowDeleteModal(false);
        setDeletingTask(null);
      }
    } catch (err) {
      setError('Failed to delete task');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
    } catch {
      // ignore
    }
    router.push('/login');
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (loading && !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">My Tasks</h1>
          <div className="flex items-center gap-3">
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">
                  {user.email.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm text-gray-500 hidden sm:block">{user.email}</span>
              </div>
            )}
            <button onClick={handleLogout} className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-md transition-colors">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {conflictError && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm text-red-700">{conflictError}</span>
            <button onClick={() => { setConflictError(null); loadTasks(filter, page); }} className="text-sm text-red-600 hover:text-red-800 font-medium">
              Dismiss
            </button>
          </div>
        )}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm text-red-700">{error}</span>
            <button onClick={() => setError(null)} className="text-sm text-red-600 hover:text-red-800 font-medium">
              Dismiss
            </button>
          </div>
        )}

        <div className="flex border-b border-gray-200 mb-4">
          {(['today', 'upcoming', 'completed'] as FilterType[]).map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setPage(1); }}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${filter === f ? 'text-blue-600 border-blue-600' : 'text-gray-500 border-transparent hover:text-gray-700'}`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-500">
            Showing <strong className="text-gray-900">{total}</strong> task{total !== 1 ? 's' : ''} in this view
          </span>
          <button
            onClick={() => { setEditingTask(null); setShowTaskModal(true); setError(null); }}
            className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
          >
            + New task
          </button>
        </div>

        <TaskList
          tasks={tasks}
          filter={filter}
          loading={loading}
          onToggle={(t) => { void handleToggleComplete(t); }}
          onEdit={(t) => { setEditingTask(t); setShowTaskModal(true); setError(null); }}
          onDelete={(t) => { setDeletingTask(t); setShowDeleteModal(true); }}
        />

        <div className="flex items-center justify-center gap-4 mt-4 text-sm">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="border border-gray-300 bg-white px-4 py-1.5 rounded-md text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Prev
          </button>
          <span className="text-gray-500">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page >= totalPages}
            className="border border-gray-300 bg-white px-4 py-1.5 rounded-md text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </main>

      {showTaskModal && (
        <TaskModal
          task={editingTask}
          onSave={handleSaveTask}
          onClose={() => { setShowTaskModal(false); setEditingTask(null); }}
        />
      )}

      {showDeleteModal && deletingTask && (
        <DeleteModal
          task={deletingTask}
          onConfirm={handleDelete}
          onCancel={() => { setShowDeleteModal(false); setDeletingTask(null); }}
        />
      )}
    </div>
  );
}
