import { create } from 'zustand'
import type { Application, Job, NotificationItem, ResumePayload } from '@/types'
import { candidateApi } from '@/services/api'

interface CandidateDataState {
  jobs: Job[]
  applications: Application[]
  notifications: NotificationItem[]
  resume: ResumePayload | null
  tick: number
  loadAll: () => Promise<void>
  bump: () => void
}

export const useCandidateDataStore = create<CandidateDataState>((set, get) => ({
  jobs: [],
  applications: [],
  notifications: [],
  resume: null,
  tick: 0,
  loadAll: async () => {
    try {
      const jobs = await candidateApi.jobs()
      try {
        const [applications, notifications, resume] = await Promise.all([
          candidateApi.applications(),
          candidateApi.notifications(),
          candidateApi.resume(),
        ])
        set({
          jobs,
          applications,
          notifications,
          resume,
          tick: get().tick + 1,
        })
      } catch {
        set({
          jobs,
          applications: [],
          notifications: [],
          resume: null,
          tick: get().tick + 1,
        })
      }
    } catch {
      set({ jobs: [], applications: [], notifications: [], resume: null })
    }
  },
  bump: () => set({ tick: get().tick + 1 }),
}))
