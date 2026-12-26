import {
  Bell,
  Bot,
  ClipboardCheck,
  Compass,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Target,
  UserCircle,
  Users,
  X,
} from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import type { IntegrationStatus } from '../types'
import { RoleBadge } from './Badges'
import { BrandLogo } from './BrandLogo'
import { HealthDot } from './Feedback'
import { ThemeToggle } from './ThemeToggle'

export const MAIN_NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Home, end: true },
  { to: '/events', label: 'Events', icon: Compass },
  { to: '/assistant', label: 'Agent Studio', icon: Bot },
  { to: '/readiness', label: 'Readiness', icon: Target },
  { to: '/teams', label: 'Team Finder', icon: Users },
  { to: '/applications', label: 'Applications', icon: ClipboardCheck },
  { to: '/notifications', label: 'Inbox', icon: Bell },
  { to: '/profile', label: 'Profile', icon: UserCircle },
  { to: '/organiser', label: 'Organiser', icon: LayoutDashboard },
  { to: '/settings', label: 'API Keys', icon: KeyRound },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [status, setStatus] = useState<IntegrationStatus | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    api.status().then(setStatus).catch(() => setStatus(null))
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const tavilyLive = status?.tavily.configured
  const geminiLive = status?.gemini.configured

  return (
    <div className="flex min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Desktop Sidebar — Clean Warm Editorial Rail */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:flex">
        <div className="flex h-16 items-center border-b border-[var(--border-subtle)] px-5">
          <Link to="/" aria-label="EventPilot Home">
            <BrandLogo />
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {MAIN_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition ${
                  isActive
                    ? 'bg-[var(--brand-soft)] font-semibold text-[var(--brand)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              <Icon className="h-[17px] w-[17px] shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Subtle Live Integration Status Footer */}
        <div className="border-t border-[var(--border-subtle)] p-3">
          <Link
            to="/settings"
            className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 transition hover:border-[var(--border-strong)]"
          >
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[var(--text-primary)]">
              <span>Live Integrations</span>
              <span className="text-[10px] font-medium text-[var(--brand)]">Manage</span>
            </div>
            <div className="space-y-1.5 text-[11px] text-[var(--text-secondary)]">
              <div className="flex items-center justify-between">
                <span>Backend API</span>
                <HealthDot ok={Boolean(status?.backend?.ok)} label={status?.backend?.ok ? 'Online' : 'Offline'} />
              </div>
              <div className="flex items-center justify-between">
                <span>Tavily Search</span>
                <HealthDot ok={Boolean(tavilyLive)} label={tavilyLive ? 'Live' : 'Add key'} />
              </div>
              <div className="flex items-center justify-between">
                <span>Gemini LLM</span>
                <HealthDot ok={Boolean(geminiLive)} label={geminiLive ? 'Live' : 'Add key'} />
              </div>
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-[#171512]/50 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
              <BrandLogo />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="rounded-lg p-1.5 hover:bg-[var(--bg-surface-muted)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {MAIN_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-[var(--brand-soft)] font-semibold text-[var(--brand)]' : 'text-[var(--text-secondary)]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            <div className="hidden items-center gap-2 text-xs font-medium text-[var(--text-muted)] lg:flex">
              <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />
              Cosmicraft Labs AI Agent Hackathon Edition
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/settings"
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] sm:inline-flex"
            >
              <KeyRound className="h-3.5 w-3.5 text-[var(--brand)]" />
              {tavilyLive && geminiLive ? 'APIs Connected' : 'Connect Tavily & Gemini'}
            </Link>
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand)] text-[11px] font-bold text-white">
                    {user.fullName[0]}
                  </span>
                  <span className="hidden sm:inline">{user.fullName.split(' ')[0]}</span>
                  <RoleBadge role={user.role} />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--brand)]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="btn-ember rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[var(--border-subtle)] px-6 py-5 text-xs text-[var(--text-muted)]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
            <div>
              <span className="font-semibold text-[var(--text-primary)]">EventPilot</span> · Built for Cosmicraft Labs (PlayByte + Lobby)
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a href="https://www.cosmicraftlabs.com/" target="_blank" rel="noreferrer" className="hover:text-[var(--brand)]">Cosmicraft Labs</a>
              <a href="https://www.cosmicraftlabs.com/playbyte" target="_blank" rel="noreferrer" className="hover:text-[var(--brand)]">PlayByte</a>
              <a href="https://www.cosmicraftlabs.com/lobby" target="_blank" rel="noreferrer" className="hover:text-[var(--brand)]">Lobby</a>
              <a href="https://www.cosmicraftlabs.com/learnbyte" target="_blank" rel="noreferrer" className="hover:text-[var(--brand)]">LearnByte</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
