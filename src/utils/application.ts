import type { ApplicationStatus } from '@/types'

export const STATUS_FLOW: ApplicationStatus[] = [
  'applied',
  'screening',
  'shortlisted',
  'interview',
  'hired',
]

export const TERMINAL: ApplicationStatus[] = ['hired', 'rejected']

export function statusLabel(s: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    applied: 'Applied',
    screening: 'Screening',
    shortlisted: 'Shortlisted',
    interview: 'Interview',
    hired: 'Hired',
    rejected: 'Rejected',
  }
  return map[s]
}

export function statusIndex(s: ApplicationStatus): number {
  if (s === 'rejected') return -1
  const i = STATUS_FLOW.indexOf(s)
  return i >= 0 ? i : 0
}
