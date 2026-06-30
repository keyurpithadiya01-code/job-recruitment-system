import { io, type Socket } from 'socket.io-client'
import type {
  ApplicationSubmittedPayload,
  NotificationSentPayload,
  ResumeUpdatedPayload,
  SocketEventName,
  StatusUpdatedPayload,
} from '@/types'
import { STORAGE } from '@/services/storageKeys'

export type SocketHandler<T> = (payload: T) => void

function getSocketBaseUrl() {
  if (
    import.meta.env.VITE_API_URL != null &&
    import.meta.env.VITE_API_URL !== ''
  ) {
    return import.meta.env.VITE_API_URL
  }
  if (typeof window !== 'undefined') {
    return window.location.origin
  }
  return ''
}

/** Socket.io client with role-specific JWT in `auth.token`. */
export function createRealtimeClient(
  role: 'candidate' | 'recruiter',
): Socket | null {
  const token = localStorage.getItem(
    role === 'candidate' ? STORAGE.CANDIDATE_TOKEN : STORAGE.RECRUITER_TOKEN,
  )
  if (!token) return null
  return io(getSocketBaseUrl(), {
    auth: { token },
    path: '/socket.io',
    transports: ['websocket', 'polling'],
  })
}

export function subscribeSocket(
  socket: Socket,
  event: SocketEventName,
  handler: SocketHandler<unknown>,
) {
  socket.on(event, handler)
  return () => {
    socket.off(event, handler)
  }
}

export type RealtimePayload<E extends SocketEventName> = E extends 'application_submitted'
  ? ApplicationSubmittedPayload
  : E extends 'status_updated'
    ? StatusUpdatedPayload
    : E extends 'resume_updated'
      ? ResumeUpdatedPayload
      : NotificationSentPayload
