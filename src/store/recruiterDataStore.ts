import { create } from 'zustand'
import type { Application, Job, NotificationItem } from '@/types'
import { recruiterApi } from '@/services/api'

interface RecruiterDataState {
  jobs: Job[]
  applications: Application[]
  notifications: NotificationItem[]
  tick: number
  loadAll: () => Promise<void>
  bump: () => void
}

export const useRecruiterDataStore = create<RecruiterDataState>((set, get) => ({
  jobs: [],
  applications: [],
  notifications: [],
  tick: 0,
  loadAll: async () => {
    try {
      const jobs = await recruiterApi.jobs()
      try {
        const [applications, notifications] = await Promise.all([
          recruiterApi.applications(),
          recruiterApi.notifications(),
        ])
        set({
          jobs,
          applications,
          notifications,
          tick: get().tick + 1,
        })
      } catch {
        set({
          jobs,
          applications: [],
          notifications: [],
          tick: get().tick + 1,
        })
      }
    } catch {
      set({ jobs: [], applications: [], notifications: [] })
    }
  },
  bump: () => set({ tick: get().tick + 1 }),
}))
