export type UserRole = 'participant' | 'team_leader' | 'organiser' | 'admin'

export interface EstimatedSkillLevel {
  category: string
  level: 'Beginner' | 'Intermediate' | 'Strong'
  score: number
  evidenceSkills: string[]
}

export interface UserProfile {
  id: string
  fullName: string
  email: string
  role: UserRole
  college: string
  educationLevel: string
  technicalSkills: string[]
  languages: string[]
  interests: string[]
  hackathonExperience: string
  preferredDomains: string[]
  availability: string
  preferredTeamSize: number
  careerInterests: string[]
  visibilityConsent: boolean
  contactConsent: boolean
  timezone: string
  notificationPrefs: {
    deadlines: boolean
    teamInvites: boolean
    taskReminders: boolean
    announcements: boolean
    emailOptIn: boolean
  }
}

export type EventCategory = 'hackathon' | 'game_jam' | 'workshop' | 'meetup'
export type EventMode = 'online' | 'offline' | 'hybrid'

export interface MatchWeights {
  skills: number
  domain: number
  eligibility: number
  experience: number
  availability: number
}

export interface EligibilityVerdict {
  eventId: string
  eventTitle: string
  status: 'eligible' | 'potentially_eligible' | 'check_rules'
  label: string
  summary: string
  sourceUrl: string
  checks: { rule: string; passed: boolean; note: string }[]
}

export interface EventRecord {
  id: string
  title: string
  category: EventCategory
  playbyteLevel?: string
  posterTheme?: 'ember' | 'sage' | 'ochre' | 'ink'
  description: string
  domains: string[]
  requiredSkills: string[]
  eligibilitySummary: string
  mode: EventMode
  location: string
  registrationUrl: string
  registrationDeadline: string
  submissionDeadline: string
  teamSizeMin: number
  teamSizeMax: number
  prizeInfo: string
  sourceUrl: string
  isVerified: boolean
  isDemo: boolean
  status: string
  saved?: boolean
  matchScore?: number
  matchReasons?: string[]
  eligibility?: EligibilityVerdict
  matchBreakdown?: {
    skills: number
    domain: number
    eligibility: number
    experience: number
    availability: number
  }
}

export interface TavilyResult {
  title: string
  url: string
  content: string
  score: number
}

export interface TavilySearchResponse {
  query: string
  answer: string
  results: TavilyResult[]
  response_time?: number
  source: string
}

export interface AgentStep {
  step: number
  tool: string
  args: Record<string, unknown>
  status: 'done' | 'error'
  summary: string
  outputPreview?: string
  durationMs: number
}

export interface AgentRunResult {
  id: string
  goal: string
  mode: string
  provider: string
  status: string
  steps: AgentStep[]
  citations: { title: string; url: string; source: string }[]
  finalResponse: string
  createdAt: string
}

export interface SkillGapItem {
  skill: string
  current: number
  target: number
  status: 'covered' | 'partial' | 'gap'
}

export interface ReadinessTask {
  id: string
  eventId?: string
  day: string
  title: string
  category: string
  estMinutes: number
  completed: boolean
  priority: 'high' | 'medium' | 'low'
}

export interface TeamCandidate {
  id: string
  displayName: string
  college: string
  educationLevel: string
  primaryRoles: string[]
  skills: string[]
  addedSkills?: string[]
  domains: string[]
  availability: string
  experience: string
  contactConsent: boolean
  complementScore?: number
  compatibilityNote: string
}

export interface TeamRecord {
  id: string
  name: string
  eventId: string
  eventTitle: string
  leaderName: string
  memberCount: number
  maxSize: number
  desiredRoles: string[]
  coveredRoles: string[]
  status: string
  description: string
}

export interface TeamInvitation {
  id: string
  toName: string
  roleOffered: string
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  createdAt: string
}

export interface ApplicationRecord {
  id: string
  eventId: string
  eventTitle: string
  category: EventCategory
  status: 'saved' | 'in_progress' | 'submitted'
  deadline: string
  teamName?: string | null
  checklist: { id: string; label: string; done: boolean }[]
  isDemo: boolean
}

export interface NotificationRecord {
  id: string
  type: string
  title: string
  body: string
  isRead: boolean
  channel: string
  createdAt: string
}

export interface PdfCitation {
  page: number
  excerpt: string
}

export interface PdfDocumentSummary {
  pageCount: number
  eligibility: PdfCitation[]
  deadlines: PdfCitation[]
  teamSize: PdfCitation[]
  submission: PdfCitation[]
}

export interface PdfDocumentRecord {
  id: string
  eventId: string
  filename: string
  pageCount: number
  summary: PdfDocumentSummary
  createdAt: string
}

export interface IntegrationStatus {
  backend?: { ok: boolean; latencyMs: number }
  tavily: { configured: boolean; masked: string }
  gemini: { configured: boolean; masked: string; model: string }
  database: { mode: string; mongodbConfigured: boolean }
}

export interface AnalyticsResponse {
  totalUsers: number
  totalEvents: number
  activeTeams: number
  agentRuns: number
  uploadedDocs: number
  teamFillPct: number
  readinessCompletionPct: number
  eventsByCategory: { category: string; count: number }[]
  toolUsage: { tool: string; calls: number }[]
  announcements: { id: string; title: string; status: string; recipients: number; createdAt: string }[]
}
