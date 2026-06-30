import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Briefcase,
  FileText,
  LayoutDashboard,
  LogOut,
  Bell,
  Sparkles,
} from 'lucide-react'
import { useCandidateAuthStore } from '@/store/candidateAuthStore'
import { useCandidateDataStore } from '@/store/candidateDataStore'
import { useCandidateRealtime } from '@/hooks/useCandidateRealtime'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

const nav = [
  { to: '/candidate', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/candidate/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/candidate/applications', label: 'Applications', icon: Sparkles },
  { to: '/candidate/resume', label: 'Resume', icon: FileText },
]

export function CandidateLayout() {
  const navigate = useNavigate()
  const user = useCandidateAuthStore((s) => s.user)
  const logout = useCandidateAuthStore((s) => s.logout)
  const loadAll = useCandidateDataStore((s) => s.loadAll)
  const notifications = useCandidateDataStore((s) => s.notifications)

  useCandidateRealtime()

  useEffect(() => {
    if (user) void loadAll()
  }, [user, loadAll])

  if (!user) return <Navigate to="/candidate/login" replace />

  const unread = notifications.filter((n) => !n.read).length

  return (
    <div className="min-h-dvh bg-gradient-to-b from-background to-muted/30">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1400px]">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r bg-card/60 p-4 backdrop-blur md:flex md:flex-col">
          <div className="mb-6 flex items-center gap-2 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">SmartHire</p>
              <p className="text-xs text-muted-foreground">Candidate</p>
            </div>
          </div>
          <ScrollArea className="flex-1 pr-2">
            <nav className="space-y-1">
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </ScrollArea>
          <Separator className="my-4" />
          <div className="rounded-xl border bg-background/60 p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Separate session
            </p>
            <p className="mt-1 text-xs leading-snug text-muted-foreground">
              Uses <code className="rounded bg-muted px-1">candidate_token</code>{' '}
              only — recruiter login won’t sign you out.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
            <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
              <div className="md:hidden">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">SmartHire</p>
                    <p className="text-xs text-muted-foreground">Candidate</p>
                  </div>
                </div>
              </div>
              <div className="hidden md:block">
                <p className="text-sm text-muted-foreground">
                  Find roles, track applications, get AI feedback.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex"
                  onClick={() => navigate('/candidate/applications')}
                >
                  <Bell className="mr-2 h-4 w-4" />
                  Alerts
                  {unread > 0 && (
                    <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">
                      {unread}
                    </span>
                  )}
                </Button>
                <ThemeToggle />
                <div className="hidden items-center gap-2 sm:flex">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback>
                      {user.name
                        .split(' ')
                        .map((x) => x[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium leading-none">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    logout()
                    navigate('/candidate/login', { replace: true })
                  }}
                  aria-label="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex gap-1 overflow-x-auto border-t px-4 py-2 md:hidden">
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </header>

          <motion.main
            className="flex-1 px-4 py-6 md:px-8"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Outlet />
          </motion.main>
        </div>
      </div>
    </div>
  )
}
