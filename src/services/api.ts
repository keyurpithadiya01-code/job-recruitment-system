/**
 * REST API backed by MongoDB (Express server). Role-specific axios instances.
 */
import type {
  Application,
  ApplicationStatus,
  CandidateUser,
  Job,
  NotificationItem,
  RecruiterUser,
  ResumePayload,
} from '@/types'
import { candidateHttp, recruiterHttp } from '@/services/http'
import { isTokenExpired, parseMockJwt } from '@/utils/jwt'
import { STORAGE } from '@/services/storageKeys'

function candidateUserFromToken(): CandidateUser {
  const token = localStorage.getItem(STORAGE.CANDIDATE_TOKEN)
  if (!token || isTokenExpired(token)) throw new Error('Unauthorized')
  const p = parseMockJwt(token)
  if (!p || p.role !== 'candidate') throw new Error('Unauthorized')
  return {
    id: p.sub,
    email: p.email ?? '',
    name: p.name ?? 'Candidate',
    role: 'candidate',
  }
}

function recruiterUserFromToken(): RecruiterUser {
  const token = localStorage.getItem(STORAGE.RECRUITER_TOKEN)
  if (!token || isTokenExpired(token)) throw new Error('Unauthorized')
  const p = parseMockJwt(token)
  if (!p || p.role !== 'recruiter') throw new Error('Unauthorized')
  return {
    id: p.sub,
    email: p.email ?? '',
    name: p.name ?? 'Recruiter',
    company: p.company ?? 'Company',
    role: 'recruiter',
  }
}

export const candidateApi = {
  jobs: async (): Promise<Job[]> => {
    const { data } = await candidateHttp.get<Job[]>('/api/jobs')
    return data
  },

  job: async (id: string): Promise<Job | undefined> => {
    try {
      const { data } = await candidateHttp.get<Job>(`/api/jobs/${id}`)
      return data
    } catch {
      return undefined
    }
  },

  applications: async (): Promise<Application[]> => {
    candidateUserFromToken()
    const { data } = await candidateHttp.get<Application[]>(
      '/api/candidate/applications',
    )
    return data
  },

  submitApplication: async (
    jobId: string,
    anonymous: boolean,
    resumeFileName?: string,
  ): Promise<Application> => {
    candidateUserFromToken()
    const { data } = await candidateHttp.post<Application>(
      '/api/candidate/applications',
      { jobId, anonymous, resumeFileName },
    )
    return data
  },

  notifications: async (): Promise<NotificationItem[]> => {
    candidateUserFromToken()
    const { data } = await candidateHttp.get<NotificationItem[]>(
      '/api/candidate/notifications',
    )
    return data
  },

  saveResume: async (
    fileName: string,
    dataUrl: string | null,
    fallbackText?: string,
  ): Promise<void> => {
    candidateUserFromToken()
    await candidateHttp.put('/api/candidate/resume', { fileName, dataUrl, fallbackText })
  },

  resume: async (): Promise<ResumePayload | null> => {
    candidateUserFromToken()
    const { data } = await candidateHttp.get<ResumePayload | null>(
      '/api/candidate/resume',
    )
    return data
  },
}

export const recruiterApi = {
  jobs: async (): Promise<Job[]> => {
    recruiterUserFromToken()
    const { data } = await recruiterHttp.get<Job[]>('/api/recruiter/jobs')
    return data
  },

  getJob: async (jobId: string): Promise<Job | undefined> => {
    recruiterUserFromToken()
    try {
      const { data } = await recruiterHttp.get<Job>(`/api/jobs/${jobId}`)
      return data
    } catch {
      return undefined
    }
  },

  createJob: async (input: Omit<Job, 'id' | 'postedAt'>): Promise<Job> => {
    recruiterUserFromToken()
    const { data } = await recruiterHttp.post<Job>('/api/recruiter/jobs', {
      title: input.title,
      company: input.company,
      location: input.location,
      type: input.type,
      salaryRange: input.salaryRange,
      description: input.description,
      skills: input.skills,
    })
    return data
  },

  updateJob: async (jobId: string, input: Partial<Job>): Promise<Job> => {
    recruiterUserFromToken()
    const payload = {
      title: input.title,
      location: input.location,
      type: input.type,
      salaryRange: input.salaryRange,
      description: input.description,
      skills: input.skills,
      status: input.status,
      company: input.company, // ignored server-side; company is locked to account
    }
    const { data } = await recruiterHttp.patch<Job>(`/api/recruiter/jobs/${jobId}`, payload)
    return data
  },

  deleteJob: async (jobId: string): Promise<void> => {
    recruiterUserFromToken()
    await recruiterHttp.delete(`/api/recruiter/jobs/${jobId}`)
  },

  applications: async (): Promise<Application[]> => {
    recruiterUserFromToken()
    const { data } = await recruiterHttp.get<Application[]>(
      '/api/recruiter/applications',
    )
    return data
  },

  getApplication: async (
    applicationId: string,
  ): Promise<{
    application: Application
    job: Job
    resume: ResumePayload | null
  }> => {
    recruiterUserFromToken()
    const { data } = await recruiterHttp.get<{
      application: Application
      job: Job
      resume: ResumePayload | null
    }>(`/api/recruiter/applications/${applicationId}`)
    return data
  },

  updateStatus: async (
    applicationId: string,
    status: ApplicationStatus,
  ): Promise<Application> => {
    recruiterUserFromToken()
    const { data } = await recruiterHttp.patch<Application>(
      `/api/recruiter/applications/${applicationId}/status`,
      { status },
    )
    return data
  },

  notifications: async (): Promise<NotificationItem[]> => {
    recruiterUserFromToken()
    const { data } = await recruiterHttp.get<NotificationItem[]>(
      '/api/recruiter/notifications',
    )
    return data
  },
}

export type { Application, Job, NotificationItem }

export const httpClients = { candidateHttp, recruiterHttp }
