import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import type { ApplicationStatus } from '@/types'
import { cn } from '@/lib/utils'
import { STATUS_FLOW, statusLabel, TERMINAL } from '@/utils/application'

interface ApplicationTimelineProps {
  status: ApplicationStatus
  className?: string
}

export function ApplicationTimeline({
  status,
  className,
}: ApplicationTimelineProps) {
  const rejected = status === 'rejected'
  const hiredIdx = STATUS_FLOW.indexOf('hired')
  const activeIdx = rejected ? hiredIdx : STATUS_FLOW.indexOf(status)

  return (
    <div className={cn('w-full', className)}>
      <ol className="relative flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        {STATUS_FLOW.map((step, i) => {
          const done = rejected ? i < hiredIdx : i < activeIdx
          const current = i === activeIdx && !rejected
          return (
            <li key={step} className="relative flex flex-1 flex-col gap-2 md:items-center">
              {i < STATUS_FLOW.length - 1 && (
                <div
                  className="absolute left-4 top-8 hidden h-[2px] w-[calc(100%-2rem)] bg-border md:block"
                  aria-hidden
                />
              )}
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                className={cn(
                  'relative z-[1] flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-semibold',
                  done && 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                  current &&
                    'border-primary bg-primary/10 text-primary shadow-[0_0_0_4px_rgba(59,130,246,0.15)]',
                  !done &&
                    !current &&
                    'border-muted bg-muted/40 text-muted-foreground',
                )}
              >
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </motion.div>
              <div className="md:text-center">
                <p
                  className={cn(
                    'text-sm font-medium',
                    current && 'text-foreground',
                    !current && 'text-muted-foreground',
                  )}
                >
                  {statusLabel(step)}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
      {rejected && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          Outcome: <strong>{statusLabel('rejected')}</strong>
          {TERMINAL.includes(status) && (
            <span className="text-muted-foreground"> — pipeline closed.</span>
          )}
        </motion.div>
      )}
    </div>
  )
}
