import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Users } from 'lucide-react'
import { useRecruiterDataStore } from '@/store/recruiterDataStore'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { statusLabel } from '@/utils/application'
import type { ApplicationStatus } from '@/types'

export function RecruiterDashboard() {
  const applications = useRecruiterDataStore((s) => s.applications)

  const funnel = useMemo(() => {
    const stages: ApplicationStatus[] = [
      'applied',
      'screening',
      'shortlisted',
      'interview',
      'hired',
    ]
    return stages.map((st) => ({
      stage: statusLabel(st),
      count: applications.filter((a) => a.status === st).length,
    }))
  }, [applications])

  const recent = useMemo(() => {
    return [...applications]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 6)
  }, [applications])

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Recruiting overview</h1>
          <p className="text-sm text-muted-foreground">
            Live pipeline fed by candidate applications — updates arrive via Socket.io
            mock events.
          </p>
        </div>
        <Button asChild className="bg-emerald-600 hover:bg-emerald-600/90">
          <Link to="/recruiter/post">Post a job</Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Total applicants',
            value: String(applications.length),
            hint: 'Across your open roles',
          },
          {
            title: 'In interview',
            value: String(
              applications.filter((a) => a.status === 'interview').length,
            ),
            hint: 'Ready for panel scheduling',
          },
          {
            title: 'Hired',
            value: String(applications.filter((a) => a.status === 'hired').length),
            hint: 'Closed-won (mock)',
          },
        ].map((item, i) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="h-full border-emerald-500/15">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold tabular-nums">{item.value}</div>
                <p className="text-xs text-muted-foreground">{item.hint}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Funnel (Recharts)</CardTitle>
            <CardDescription>Applicants by stage for your company roles.</CardDescription>
          </CardHeader>
          <CardContent className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={funnel}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgb(16,185,129)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="rgb(16,185,129)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid hsl(var(--border))',
                    background: 'hsl(var(--card))',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="rgb(16,185,129)"
                  fillOpacity={1}
                  fill="url(#colorCount)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Latest movement
            </CardTitle>
            <CardDescription>Recent status changes (mock timestamps).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recent.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No applicants yet — keep the candidate portal open and apply from the
                other tab.
              </p>
            )}
            {recent.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-lg border bg-muted/10 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.candidateName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {a.anonymous ? 'Anonymous application' : a.candidateEmail}
                  </p>
                </div>
                <Badge variant="secondary">{statusLabel(a.status)}</Badge>
              </div>
            ))}
            <Button asChild variant="outline" className="w-full">
              <Link to="/recruiter/applicants">Open applicant inbox</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
