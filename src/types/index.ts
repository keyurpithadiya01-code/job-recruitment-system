export type UserRole = 'candidate' | 'recruiter'

export interface CandidateUser {
  id: string
  email: string
  name: string
  role: 'candidate'
}

export interface RecruiterUser {
  id: string
  email: string
  name: string
  role: 'recruiter'
  company: string
}

export type ApplicationStatus =
  | 'applied'
  | 'screening'
  | 'shortlisted'
  | 'interview'
  | 'hired'
  | 'rejected'

export interface Job {
  id: string
  title: string
  company: string
  location: string
  type: 'full-time' | 'contract' | 'part-time'
  salaryRange: string
  description: string
  skills: string[]
  status: 'open' | 'closed' | 'deleted'
  postedAt: string
  recruiterId: string
}

export interface Application {
  id: string
  jobId: string
  candidateId: string
  candidateName: string
  candidateEmail: string
  status: ApplicationStatus
  anonymous: boolean
  appliedAt: string
  updatedAt: string
  resumeFileName?: string
  aiFeedback?: string
  aiFeedbackStatus?: 'pending' | 'ready' | 'failed' | null
  aiFeedbackGeneratedAt?: string | null
  aiMatchScore?: number | null
  aiMissingSkills?: string[]
}

export interface NotificationItem {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
  audience: 'candidate' | 'recruiter'
  userId?: string
  jobId?: string
  applicationId?: string
}

export interface ResumeMeta {
  fileName: string
  uploadedAt: string
  previewUrl: string | null
}

/** Parsed from PDF text on the server (section boundaries + keyword extraction). */
export interface ResumeSection {
  id: string
  title: string
  content: string
  keywords: string[]
}

export interface ResumePayload {
  fileName: string
  uploadedAt: string
  dataUrl: string | null
  sections: ResumeSection[]
  extractedTextLength: number
}

export type SocketEventName =
  | 'application_submitted'
  | 'status_updated'
  | 'notification_sent'
  | 'resume_updated'

export interface ApplicationSubmittedPayload {
  application: Application
  job: Job
}

export interface StatusUpdatedPayload {
  application: Application
  job: Job
}

export interface NotificationSentPayload {
  notification: NotificationItem
  targetRole: UserRole
  candidateId?: string
}

export interface ResumeUpdatedPayload {
  candidateId: string
}
