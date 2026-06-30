import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { ResumeSection } from '@/types'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'

interface ResumeSectionOutlineProps {
  sections: ResumeSection[]
  className?: string
}

export function ResumeSectionOutline({
  sections,
  className,
}: ResumeSectionOutlineProps) {
  const [open, setOpen] = useState<Record<string, boolean>>({})

  if (!sections.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No sections detected yet. Upload a PDF with clear headings (e.g. Experience,
        Education, Skills) so the parser can split the document.
      </p>
    )
  }

  return (
    <div className={cn('space-y-2', className)}>
      {sections.map((sec, i) => {
        const isOpen = open[sec.id] ?? i < 3
        return (
          <motion.div
            key={sec.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="overflow-hidden rounded-lg border bg-card/50"
          >
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-medium hover:bg-muted/40"
              onClick={() =>
                setOpen((o) => ({ ...o, [sec.id]: !isOpen }))
              }
            >
              <span className="truncate">{sec.title}</span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 transition-transform',
                  isOpen && 'rotate-180',
                )}
              />
            </button>
            {isOpen && (
              <div className="border-t px-3 py-2">
                <div className="mb-2 flex flex-wrap gap-1">
                  {sec.keywords.slice(0, 10).map((k) => (
                    <Badge key={k} variant="secondary" className="text-[10px] font-normal">
                      {k}
                    </Badge>
                  ))}
                </div>
                <ScrollArea className="h-[min(160px,40vh)]">
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                    {sec.content}
                  </p>
                </ScrollArea>
              </div>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}
