import { Check, Lock, Plus, UserPlus, Users, X } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { EmptyState, ErrorBanner, LoadingSkeleton, SuccessBanner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { api } from '../services/api'
import type { EventRecord, TeamCandidate, TeamInvitation, TeamRecord } from '../types'

export function TeamFinderPage() {
  const [teams, setTeams] = useState<TeamRecord[]>([])
  const [candidates, setCandidates] = useState<TeamCandidate[]>([])
  const [invitations, setInvitations] = useState<TeamInvitation[]>([])
  const [events, setEvents] = useState<EventRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ name: '', eventId: 'evt-ai-agent-hackathon', maxSize: 4, desiredRoles: 'Frontend, UI/UX', description: '' })

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [tRes, cRes, iRes, eRes] = await Promise.all([
        api.listTeams(),
        api.teamRecommendations(),
        api.listInvitations(),
        api.listEvents(),
      ])
      setTeams(tRes.teams)
      setCandidates(cRes.candidates)
      setInvitations(iRes.invitations)
      setEvents(eRes.events)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teams.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.createTeam({
        name: form.name,
        eventId: form.eventId,
        maxSize: form.maxSize,
        desiredRoles: form.desiredRoles.split(',').map((s) => s.trim()).filter(Boolean),
        description: form.description,
      })
      setCreateOpen(false)
      setForm({ name: '', eventId: 'evt-ai-agent-hackathon', maxSize: 4, desiredRoles: 'Frontend, UI/UX', description: '' })
      setNotice('Team created.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create team.')
    }
  }

  const handleInvite = async (c: TeamCandidate) => {
    try {
      await api.sendInvite({ toName: c.displayName, roleOffered: c.primaryRoles[0] || 'Builder' })
      setNotice(`Invitation sent to ${c.displayName}.`)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invitation.')
    }
  }

  const handleInviteStatus = async (id: string, status: 'accepted' | 'rejected') => {
    try {
      await api.updateInvitation(id, status)
      setInvitations((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status } : inv)))
      setNotice(`Invitation marked ${status}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update invitation.')
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">Collaboration</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Team Finder</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live complementary skill matching — highlighting the skills each builder adds to your stack.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-ember inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Create Team
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {notice && <SuccessBanner message={notice} />}

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {teams.map((t) => (
              <div key={t.id} className="card-editorial p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">{t.name}</h2>
                    <p className="text-xs font-medium text-[var(--brand)]">{t.eventTitle}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 font-mono text-xs">
                    <Users className="h-3 w-3" /> {t.memberCount}/{t.maxSize}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{t.description}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span><span className="text-[var(--text-muted)]">Covered:</span> <strong className="text-[var(--sage)]">{t.coveredRoles.join(', ')}</strong></span>
                  <span><span className="text-[var(--text-muted)]">Open:</span> <strong>{t.desiredRoles.join(', ')}</strong></span>
                </div>
              </div>
            ))}
          </div>

          <section className="card-editorial space-y-4 p-6">
            <div>
              <h2 className="font-display text-lg font-bold">Complementary Skill Matches (Backend Ranked)</h2>
              <p className="text-xs text-[var(--text-muted)]">Private contacts remain hidden unless consent is granted.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {candidates.map((c) => {
                const existing = invitations.find((inv) => inv.toName === c.displayName && inv.status === 'pending')
                return (
                  <div key={c.id} className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-bold">{c.displayName}</h3>
                        <span className="rounded-full bg-[var(--sage-soft)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--sage)]">
                          {c.complementScore ?? 0}%
                        </span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                        <Lock className="h-2.5 w-2.5" /> {c.contactConsent ? 'Opt-in contact' : 'Private'} · {c.educationLevel}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {c.primaryRoles.map((r) => (
                          <span key={r} className="rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand)]">{r}</span>
                        ))}
                      </div>
                      {c.addedSkills && c.addedSkills.length > 0 && (
                        <div className="mt-2 text-[11px] text-[var(--sage)]">
                          +{c.addedSkills.slice(0, 3).join(', ')}
                        </div>
                      )}
                      <p className="mt-2 text-[11px] text-[var(--text-secondary)]">{c.compatibilityNote}</p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(existing)}
                      onClick={() => handleInvite(c)}
                      className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                        existing ? 'bg-[var(--sage-soft)] text-[var(--sage)]' : 'btn-ink'
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {existing ? 'Pending invite' : 'Invite'}
                    </button>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card-editorial space-y-3 p-5">
            <h2 className="font-display text-base font-bold">Invitations ({invitations.length})</h2>
            {invitations.length === 0 ? (
              <EmptyState icon={Users} title="No invitations sent yet" description="Send an invite to a complementary builder above to start tracking responses." />
            ) : (
              <div className="space-y-2">
                {invitations.map((inv) => (
                  <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-2.5 text-xs">
                    <div>
                      <strong>{inv.toName}</strong> · <span className="text-[var(--text-muted)]">{inv.roleOffered}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 font-mono text-[10px] capitalize">{inv.status}</span>
                      {inv.status === 'pending' && (
                        <>
                          <button type="button" onClick={() => handleInviteStatus(inv.id, 'accepted')} aria-label="Accept invite" className="rounded-lg bg-[var(--sage-soft)] p-1 text-[var(--sage)]">
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => handleInviteStatus(inv.id, 'rejected')} aria-label="Reject invite" className="rounded-lg bg-rose-500/10 p-1 text-rose-600">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create a team">
        <form onSubmit={handleCreate} className="space-y-4">
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Team name" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={form.eventId} onChange={(e) => setForm({ ...form, eventId: e.target.value })} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm">
              {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
            </select>
            <input type="number" min={2} max={6} value={form.maxSize} onChange={(e) => setForm({ ...form, maxSize: Number(e.target.value) })} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          </div>
          <input value={form.desiredRoles} onChange={(e) => setForm({ ...form, desiredRoles: e.target.value })} placeholder="Open roles (comma-separated)" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What are you building?" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="submit" className="btn-ember rounded-xl px-5 py-2 text-xs font-semibold">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
