import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useRecruiterDataStore } from '@/store/recruiterDataStore'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { statusLabel } from '@/utils/application'
import type { ApplicationStatus } from '@/types'

const ALL = 'all'

export function RecruiterApplicants() {
  const [searchParams] = useSearchParams()
  const jobFilter = searchParams.get('job') ?? ALL

  const applications = useRecruiterDataStore((s) => s.applications)
  const jobs = useRecruiterDataStore((s) => s.jobs)

  const [q, setQ] = useState('')
  const [status, setStatus] = useState<string>(ALL)

  const rows = useMemo(() => {
    let list = applications
    if (jobFilter && jobFilter !== ALL) {
      list = list.filter((a) => a.jobId === jobFilter)
    }
    if (status !== ALL) {
      list = list.filter((a) => a.status === status)
    }
    const s = q.trim().toLowerCase()
    if (!s) return list
    return list.filter(
      (a) =>
        a.candidateName.toLowerCase().includes(s) ||
        a.candidateEmail.toLowerCase().includes(s),
    )
  }, [applications, jobFilter, q, status])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Applicants</h1>
        <p className="text-sm text-muted-foreground">
          Filter, open a profile, and move candidates through stages — candidates get
          Socket.io updates immediately.
        </p>
      </div>

      <Card className="border-emerald-500/10">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filters</CardTitle>
          <CardDescription>Search + stage filter + optional job scope.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or email…"
              className="pl-9"
            />
          </div>
          <div className="w-full md:w-56">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Stage" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All stages</SelectItem>
                {(
                  [
                    'applied',
                    'screening',
                    'shortlisted',
                    'interview',
                    'hired',
                    'rejected',
                  ] satisfies ApplicationStatus[]
                ).map((st) => (
                  <SelectItem key={st} value={st}>
                    {statusLabel(st)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {jobFilter && jobFilter !== ALL && (
            <Badge variant="outline" className="h-9 px-3">
              Scoped to job: {jobs.find((j) => j.id === jobFilter)?.title ?? jobFilter}
            </Badge>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {rows.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>No applicants match</CardTitle>
              <CardDescription>
                Apply from the candidate portal in another tab to see rows appear here.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {rows.map((a, i) => {
          const job = jobs.find((j) => j.id === a.jobId)
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
            >
              <Card className="border-emerald-500/10">
                <CardContent className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{a.candidateName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {a.anonymous ? 'Anonymous email hidden' : a.candidateEmail}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {job?.title ?? 'Role'} · Applied{' '}
                      {new Date(a.appliedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {a.anonymous && <Badge variant="outline">Anonymous</Badge>}
                    <Badge variant="secondary">{statusLabel(a.status)}</Badge>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/recruiter/applicants/${a.id}`}>Open profile</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
