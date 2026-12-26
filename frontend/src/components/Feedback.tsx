import { AlertCircle, CheckCircle2, HelpCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import React from 'react'

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-20 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
        />
      ))}
    </div>
  )
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300"
    >
      <span className="inline-flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        {message}
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 font-semibold hover:bg-rose-500/10"
        >
          <RefreshCw className="h-3 w-3" /> Retry
        </button>
      )}
    </div>
  )
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--sage)]/30 bg-[var(--sage-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--sage)]">
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      {message}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="card-editorial flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-[var(--text-muted)]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-base font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function EligibilityPill({
  status,
  label,
}: {
  status: 'eligible' | 'potentially_eligible' | 'check_rules'
  label: string
}) {
  if (status === 'eligible') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sage-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sage)]">
        <ShieldCheck className="h-3 w-3" /> {label}
      </span>
    )
  }
  if (status === 'potentially_eligible') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
        <CheckCircle2 className="h-3 w-3" /> {label}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ochre-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ochre)]">
      <HelpCircle className="h-3 w-3" /> {label}
    </span>
  )
}

export function HealthDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[10px]">
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-[var(--sage)]' : 'bg-[var(--ochre)]'}`} />
      {label}
    </span>
  )
}
