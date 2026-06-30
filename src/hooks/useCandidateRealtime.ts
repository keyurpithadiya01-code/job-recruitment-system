import { useEffect } from 'react'
import type { NotificationSentPayload } from '@/types'
import { createRealtimeClient, subscribeSocket } from '@/services/socket'
import { useCandidateDataStore } from '@/store/candidateDataStore'
import { useCandidateAuthStore } from '@/store/candidateAuthStore'

export function useCandidateRealtime() {
  const user = useCandidateAuthStore((s) => s.user)
  const loadAll = useCandidateDataStore((s) => s.loadAll)

  useEffect(() => {
    if (!user) return
    const socket = createRealtimeClient('candidate')
    if (!socket) return

    const unsubApp = subscribeSocket(socket, 'application_submitted', () => {
      void loadAll()
    })
    const unsubStatus = subscribeSocket(socket, 'status_updated', () => {
      void loadAll()
    })
    const unsubNotif = subscribeSocket(socket, 'notification_sent', (p) => {
      const pl = p as NotificationSentPayload
      if (pl.targetRole === 'candidate' && pl.candidateId === user.id) {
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
