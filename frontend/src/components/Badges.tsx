import { CheckCircle2 } from 'lucide-react'
import type { UserRole } from '../types'

export function OfficialBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sage-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sage)]">
      <CheckCircle2 className="h-3 w-3" />
      Ecosystem
    </span>
  )
}

export function SamplePill() {
  return (
    <span className="inline-flex items-center rounded-full bg-[var(--ochre-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ochre)]">
      Sample
    </span>
  )
}

export function EstimatedPill({ label = 'Self-reported estimate' }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
      {label}
    </span>
  )
}

export function RoleBadge({ role }: { role: UserRole }) {
  const labels: Record<UserRole, string> = {
    participant: 'Participant',
    team_leader: 'Team Lead',
    organiser: 'Organiser',
    admin: 'Admin',
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
      {labels[role]}
    </span>
  )
}
