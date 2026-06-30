import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Briefcase, FileText, LineChart, Zap } from 'lucide-react'
import { useCandidateDataStore } from '@/store/candidateDataStore'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { statusLabel } from '@/utils/application'

export function CandidateDashboard() {
  const applications = useCandidateDataStore((s) => s.applications)
  const jobs = useCandidateDataStore((s) => s.jobs)
  const notifications = useCandidateDataStore((s) => s.notifications)

  const active = applications.filter((a) => !['hired', 'rejected'].includes(a.status))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Real-time updates via Socket.io; data persisted in MongoDB.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Active applications',
            value: String(active.length),
            hint: 'Moving through the funnel',
            icon: LineChart,
          },
          {
            title: 'Open roles',
            value: String(jobs.length),
            hint: 'From the shared mock job board',
            icon: Briefcase,
          },
          {
            title: 'Unread alerts',
            value: String(notifications.filter((n) => !n.read).length),
            hint: 'Socket events + notifications feed',
            icon: Zap,
          },
        ].map((item, i) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="h-full">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
                <item.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold tabular-nums">{item.value}</div>
                <p className="text-xs text-muted-foreground">{item.hint}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent applications</CardTitle>
              <CardDescription>Status updates appear instantly.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/candidate/applications">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[280px] pr-3">
              <div className="space-y-3">
                {applications.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No applications yet — browse jobs and apply.
                  </p>
                )}
                {applications.slice(0, 8).map((a) => {
                  const job = jobs.find((j) => j.id === a.jobId)
                  return (
                    <Link
                      key={a.id}
                      to={job?.id ? `/candidate/jobs/${job.id}` : '/candidate/applications'}
                      className="block"
                    >
                      <div className="flex items-start justify-between gap-3 rounded-lg border bg-card/40 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {job?.title ?? 'Role'}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {job?.company ?? ''}
                          </p>
                        </div>
                        <Badge variant="secondary">{statusLabel(a.status)}</Badge>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Fired on <code className="rounded bg-muted px-1">application_submitted</code>{' '}
              and <code className="rounded bg-muted px-1">status_updated</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[280px] pr-3">
              <div className="space-y-3">
                {notifications.length === 0 && (
                  <p className="text-sm text-muted-foreground">No notifications yet.</p>
                )}
                {notifications.slice(0, 12).map((n) => (
                  <Link
                    key={n.id}
                    to={n.jobId ? `/candidate/jobs/${n.jobId}` : '/candidate/applications'}
                    className="block"
                  >
                    <div className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-muted-foreground">{n.body}</p>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Next steps</CardTitle>
          <CardDescription>
            Upload a PDF resume and apply with optional anonymity.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link to="/candidate/jobs">
              <Briefcase className="mr-2 h-4 w-4" />
              Browse jobs
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/candidate/resume">
              <FileText className="mr-2 h-4 w-4" />
              Manage resume
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
