import { Bell, CheckCheck, Inbox, Plus } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { EmptyState, ErrorBanner, LoadingSkeleton, SuccessBanner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { api } from '../services/api'
import type { NotificationRecord } from '../types'

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [reminderOpen, setReminderOpen] = useState(false)
  const [form, setForm] = useState({ title: '', body: '' })

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const r = await api.listNotifications()
      setItems(r.notifications)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const markRead = async (id: string) => {
    try {
      await api.markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update notification.')
    }
  }

  const markAll = async () => {
    try {
      await api.markAllRead()
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setNotice('All notifications marked read.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all read.')
    }
  }

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.createReminder(form.title, form.body)
      setReminderOpen(false)
      setForm({ title: '', body: '' })
      setNotice('Reminder added to inbox.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create reminder.')
    }
  }

  const displayed = filter === 'unread' ? items.filter((n) => !n.isRead) : items

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">Updates</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Inbox</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={markAll} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold">
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
          <button type="button" onClick={() => setReminderOpen(true)} className="btn-ember inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold">
            <Plus className="h-3.5 w-3.5" /> New Reminder
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {notice && <SuccessBanner message={notice} />}

      <div className="flex gap-2">
        {(['all', 'unread'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold capitalize ${
              filter === f ? 'btn-ink' : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : displayed.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="You are all caught up"
          description="Reminders from Agent Studio or approved organiser announcements will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {displayed.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => !n.isRead && markRead(n.id)}
              className={`card-editorial flex w-full items-start gap-3 p-4 text-left transition ${
                n.isRead ? 'opacity-70' : 'border-[var(--brand)]/40'
              }`}
            >
              <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.isRead ? 'text-[var(--text-muted)]' : 'text-[var(--brand)]'}`} />
              <div className="flex-1">
                <div className="text-sm font-semibold">{n.title}</div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{n.body}</p>
              </div>
              <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{n.isRead ? 'read' : n.type}</span>
            </button>
          ))}
        </div>
      )}

      <Modal open={reminderOpen} onClose={() => setReminderOpen(false)} title="Create reminder" maxWidth="max-w-md">
        <form onSubmit={addReminder} className="space-y-3">
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Reminder title" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          <textarea required rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Details or deadline note..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReminderOpen(false)} className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="submit" className="btn-ember rounded-xl px-4 py-2 text-xs font-semibold">Save Reminder</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
