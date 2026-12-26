export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Custom geometric paper-compass + spark monogram (not generic sparkle icon!) */}
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#171512] text-[#faf8f4] shadow-sm dark:bg-[#f26841] dark:text-[#12110f]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2.5L20 12l-8 9.5L4 12 12 2.5z" />
          <path d="M12 7.5l3 4.5-3 4.5-3-4.5 3-4.5z" fill="#de4a24" stroke="none" className="dark:fill-[#12110f]" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[17px] font-extrabold tracking-tight text-[var(--text-primary)]">
            EventPilot
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            PlayByte × Lobby
          </div>
        </div>
      )}
    </div>
  )
}
