import type {
  AgentRunResult,
  AnalyticsResponse,
  ApplicationRecord,
  EligibilityVerdict,
  EventRecord,
  IntegrationStatus,
  NotificationRecord,
  PdfCitation,
  PdfDocumentRecord,
  ReadinessTask,
  SkillGapItem,
  TavilySearchResponse,
  TeamCandidate,
  TeamInvitation,
  TeamRecord,
  UserProfile,
} from '../types'

const TOKEN_KEY = 'eventpilot-jwt'
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const isFormData = options.body instanceof FormData
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {}),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  const text = await res.text()
  let data: any = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { detail: text || 'Unexpected server response' }
  }
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`)
  }
  return data as T
}

export const api = {
  health: () => apiFetch<{ ok: boolean }>('/api/health'),
  status: () => apiFetch<IntegrationStatus>('/api/status'),
  saveKeys: (payload: { tavilyApiKey?: string; geminiApiKey?: string; geminiModel?: string; mongodbUri?: string }) =>
    apiFetch<{ saved: string[]; status: IntegrationStatus }>('/api/config/keys', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  clearKey: (keyName: 'TAVILY_API_KEY' | 'GEMINI_API_KEY' | 'MONGODB_URI') =>
    apiFetch<{ removed: string; status: IntegrationStatus }>(`/api/config/keys/${keyName}`, { method: 'DELETE' }),
  testTavily: () =>
    apiFetch<{ ok: boolean; resultCount: number; latencyMs: number; sampleTitle: string }>('/api/config/test/tavily', {
      method: 'POST',
    }),
  testGemini: () =>
    apiFetch<{ ok: boolean; model: string; latencyMs: number }>('/api/config/test/gemini', { method: 'POST' }),

  signup: (payload: Record<string, unknown>) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => apiFetch<{ user: UserProfile }>('/api/auth/me'),
  updateProfile: (patch: Partial<UserProfile>) =>
    apiFetch<{ user: UserProfile }>('/api/profile', { method: 'PATCH', body: JSON.stringify(patch) }),

  listEvents: () => apiFetch<{ events: EventRecord[]; personalizedFor: string }>('/api/events'),
  checkEligibility: (eventId: string, teamSize = 3) =>
    apiFetch<EligibilityVerdict>(`/api/events/${eventId}/eligibility`, { method: 'POST', body: JSON.stringify({ teamSize }) }),
  toggleSaveEvent: (eventId: string) =>
    apiFetch<{ eventId: string; saved: boolean }>(`/api/events/${eventId}/save`, { method: 'POST' }),

  tavilySearch: (query: string, maxResults = 6, searchDepth = 'basic') =>
    apiFetch<TavilySearchResponse>('/api/tavily/search', {
      method: 'POST',
      body: JSON.stringify({ query, maxResults, searchDepth }),
    }),

  runAssistant: (goal: string, mode = 'orchestrator') =>
    apiFetch<AgentRunResult>('/api/assistant/run', { method: 'POST', body: JSON.stringify({ goal, mode }) }),
  assistantLogs: () => apiFetch<{ logs: AgentRunResult[] }>('/api/assistant/logs'),

  getReadiness: (eventId = 'evt-ai-agent-hackathon') =>
    apiFetch<{ event: EventRecord | null; skillGaps: SkillGapItem[]; tasks: ReadinessTask[] }>(
      `/api/readiness?event_id=${encodeURIComponent(eventId)}`
    ),
  generateReadiness: (eventId: string) =>
    apiFetch<{ eventId: string; tasksCreated: number; skillGaps: SkillGapItem[] }>('/api/readiness/generate', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    }),
  toggleTask: (taskId: string) =>
    apiFetch<{ id: string; completed: boolean }>(`/api/readiness/tasks/${taskId}`, { method: 'PATCH' }),

  listTeams: () => apiFetch<{ teams: TeamRecord[] }>('/api/teams'),
  teamRecommendations: () => apiFetch<{ candidates: TeamCandidate[] }>('/api/teams/recommendations'),
  createTeam: (payload: { name: string; eventId: string; maxSize: number; desiredRoles: string[]; description: string }) =>
    apiFetch<{ id: string; created: boolean }>('/api/teams', { method: 'POST', body: JSON.stringify(payload) }),
  listInvitations: () => apiFetch<{ invitations: TeamInvitation[] }>('/api/teams/invitations'),
  sendInvite: (payload: { toName: string; teamId?: string; roleOffered: string }) =>
    apiFetch<{ id: string; status: string }>('/api/teams/invite', { method: 'POST', body: JSON.stringify(payload) }),
  updateInvitation: (id: string, status: 'accepted' | 'rejected' | 'cancelled') =>
    apiFetch<{ id: string; status: string }>(`/api/teams/invitations/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  listApplications: () => apiFetch<{ applications: ApplicationRecord[] }>('/api/applications'),
  createApplication: (eventId: string, status = 'saved', teamName?: string) =>
    apiFetch<{ id: string; created?: boolean; alreadyExists?: boolean }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ eventId, status, teamName }),
    }),
  toggleApplicationCheck: (appId: string, itemId: string) =>
    apiFetch<{ id: string; status: string; checklist: { id: string; label: string; done: boolean }[] }>(
      `/api/applications/${appId}/checklist`,
      { method: 'PATCH', body: JSON.stringify({ itemId }) }
    ),

  listNotifications: () => apiFetch<{ notifications: NotificationRecord[] }>('/api/notifications'),
  markNotificationRead: (id: string) =>
    apiFetch<{ id: string; isRead: boolean }>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiFetch<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
  createReminder: (title: string, body: string) =>
    apiFetch<{ id: string; created: boolean }>('/api/notifications/reminders', {
      method: 'POST',
      body: JSON.stringify({ title, body }),
    }),

  createAnnouncement: (payload: { title: string; body: string; confirmed: boolean }) =>
    apiFetch<{ id: string; status: string }>('/api/organiser/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listDocuments: () => apiFetch<{ documents: PdfDocumentRecord[] }>('/api/documents'),
  uploadPdf: (file: File, eventId = 'evt-ai-agent-hackathon') => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('eventId', eventId)
    return apiFetch<PdfDocumentRecord>('/api/documents/upload', { method: 'POST', body: fd })
  },
  askDocument: (docId: string, question: string) =>
    apiFetch<{ answer: string; citations: PdfCitation[]; grounded: boolean; provider: string }>(
      `/api/documents/${docId}/ask`,
      { method: 'POST', body: JSON.stringify({ question }) }
    ),

  analytics: () => apiFetch<AnalyticsResponse>('/api/analytics'),

  hackathonRubric: () =>
    apiFetch<{
      event: string
      organizer: string
      dates: string
      window: string
      team: string
      theme: string
      criteria: { label: string; feature: string; ready: boolean }[]
      completedRuns: number
      tavilyConnected: boolean
      geminiConnected: boolean
    }>('/api/hackathon/rubric'),
}
