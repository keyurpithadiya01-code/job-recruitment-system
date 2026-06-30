import { useEffect } from 'react'
import type { NotificationSentPayload } from '@/types'
import { createRealtimeClient, subscribeSocket } from '@/services/socket'
import { useRecruiterDataStore } from '@/store/recruiterDataStore'
import { useRecruiterAuthStore } from '@/store/recruiterAuthStore'

export function useRecruiterRealtime() {
  const user = useRecruiterAuthStore((s) => s.user)
  const loadAll = useRecruiterDataStore((s) => s.loadAll)

  useEffect(() => {
    if (!user) return
    const socket = createRealtimeClient('recruiter')
    if (!socket) return

    const unsubApp = subscribeSocket(socket, 'application_submitted', () => {
      void loadAll()
    })
    const unsubStatus = subscribeSocket(socket, 'status_updated', () => {
      void loadAll()
    })
    const unsubNotif = subscribeSocket(socket, 'notification_sent', (p) => {
      const pl = p as NotificationSentPayload
      if (pl.targetRole === 'recruiter' && pl.notification) {
        void loadAll()
      }
    })
    const unsubResume = subscribeSocket(socket, 'resume_updated', () => {
      void loadAll()
    })

    return () => {
      unsubApp()
      unsubStatus()
      unsubNotif()
      unsubResume()
      socket.close()
    }
  }, [user, loadAll])
}
