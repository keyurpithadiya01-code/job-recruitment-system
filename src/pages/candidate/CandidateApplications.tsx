import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCandidateDataStore } from '@/store/candidateDataStore'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ApplicationTimeline } from '@/components/candidate/ApplicationTimeline'
import { statusLabel } from '@/utils/application'

export function CandidateApplications() {
  const applications = useCandidateDataStore((s) => s.applications)
  const jobs = useCandidateDataStore((s) => s.jobs)

  const rows = useMemo(() => {
    return [...applications].sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
  }, [applications])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
        <p className="text-sm text-muted-foreground">
          Timeline updates when recruiters move your stage — listen for{' '}
          <code className="rounded bg-muted px-1">status_updated</code>.
        </p>
      </div>

      <div className="space-y-4">
        {rows.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>No applications yet</CardTitle>
              <CardDescription>
                Apply to a job — you’ll see the full tracker here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                to="/candidate/jobs"
              >
                Browse jobs
              </Link>
            </CardContent>
          </Card>
        )}

        {rows.map((a, i) => {
          const job = jobs.find((j) => j.id === a.jobId)
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card>
                <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <CardTitle className="text-lg">{job?.title ?? 'Role'}</CardTitle>
                    <CardDescription>
                      {job?.company ?? ''} · Applied{' '}
                      {new Date(a.appliedAt).toLocaleString()}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{statusLabel(a.status)}</Badge>
                    {a.anonymous && (
                      <Badge variant="outline">Anonymous</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ApplicationTimeline status={a.status} />
                  {a.status === 'rejected' && a.aiFeedback && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">AI feedback</p>
                        {typeof a.aiMatchScore === 'number' && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            Match score: {a.aiMatchScore}%
                          </span>
                        )}
                        {a.aiFeedbackStatus === 'pending' && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            Generating...
                          </span>
                        )}
                      </div>

                      <div className="mt-3 space-y-2">
                        {Array.isArray(a.aiMissingSkills) && (
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">
                              Missing skills
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {a.aiFeedbackStatus === 'pending'
                                ? 'Calculating missing skills...'
                                : a.aiMissingSkills.length > 0
                                  ? a.aiMissingSkills.join(', ')
                                  : 'No major missing skills detected (based on extracted keywords).'}
                            </p>
                          </div>
                        )}

                        <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                          {a.aiFeedback}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
