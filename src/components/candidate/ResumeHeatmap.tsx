import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { ResumeSection } from '@/types'
import {
  scoreSectionsDensity,
  scoreSectionsForJob,
} from '@/utils/resumeHeatmap'

interface ResumeHeatmapProps {
  sections: ResumeSection[]
  /** When set, scores each section against this role (skills + description). */
  jobSkills?: string[]
  jobDescription?: string
}

export function ResumeHeatmap({
  sections,
  jobSkills = [],
  jobDescription = '',
}: ResumeHeatmapProps) {
  const hasJobContext = jobSkills.length > 0 || jobDescription.length > 40

  const rows = hasJobContext
    ? scoreSectionsForJob(sections, jobSkills, jobDescription).sectionScores
    : scoreSectionsDensity(sections)

  if (!sections.length) {
    return (
      <div className="rounded-lg border border-dashed bg-muted/20 p-4 text-center text-sm text-muted-foreground">
        Upload a PDF to extract sections and run keyword alignment analysis.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold">Section × role alignment</h4>
        <p className="text-xs text-muted-foreground">
          {hasJobContext
            ? 'Each bar shows how strongly that section matches the job skills and description (extracted from your PDF).'
            : 'Relative keyword density per section until a job is selected for comparison.'}
        </p>
      </div>

      <div className="space-y-3">
        {rows.map((row, i) => (
          <motion.div
            key={row.sectionId}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-foreground">{row.title}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {row.score}%
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <motion.div
                className={cn(
                  'h-full rounded-full bg-gradient-to-r from-amber-500/80 to-primary',
                )}
                initial={{ width: 0 }}
                animate={{ width: `${row.score}%` }}
                transition={{ duration: 0.45, delay: i * 0.05 }}
              />
            </div>
            {row.matchedSkills.length > 0 && (
              <p className="text-[10px] text-muted-foreground">
                Matches: {row.matchedSkills.slice(0, 8).join(' · ')}
              </p>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}
