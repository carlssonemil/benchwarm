'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useRecentTeams } from '@/hooks/use-recent-teams'
import { getTeamsSummary } from '@/actions/team-actions'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { XIcon } from 'lucide-react'
import type { TeamSummary } from '@/types/database'

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function RecentTeams() {
  const { teams, removeTeam } = useRecentTeams()
  const [summaries, setSummaries] = useState<TeamSummary[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (teams.length === 0) { setSummaries([]); return }
    setLoading(true)
    getTeamsSummary(teams.map(t => t.slug))
      .then(data => {
        // Preserve the localStorage order (most-recently-visited first)
        const bySlug = new Map(data.map(d => [d.slug, d]))
        setSummaries(teams.flatMap(t => {
          const s = bySlug.get(t.slug)
          return s ? [s] : []
        }))
      })
      .finally(() => setLoading(false))
  }, [teams])

  if (teams.length === 0) return null

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold tracking-tight">Your teams</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {loading
          ? teams.map(t => (
              <div key={t.slug} className="rounded-xl border bg-card p-4 animate-pulse flex items-center gap-3">
                <div className="size-10 rounded-lg bg-muted shrink-0" />
                <div className="flex flex-col gap-2 flex-1">
                  <div className="h-4 w-28 rounded bg-muted" />
                  <div className="h-3.5 w-48 rounded bg-muted" />
                  <div className="h-3.5 w-24 rounded bg-muted" />
                </div>
              </div>
            ))
          : summaries.map(summary => (
              <TeamCard
                key={summary.slug}
                summary={summary}
                onRemove={() => removeTeam(summary.slug)}
              />
            ))}
      </div>
    </section>
  )
}

function TeamCard({ summary, onRemove }: { summary: TeamSummary; onRemove: () => void }) {
  const router = useRouter()

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(`/team/${summary.slug}`)}
      onKeyDown={e => { if (e.key === 'Enter') router.push(`/team/${summary.slug}`) }}
      className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:bg-accent/40 transition-colors cursor-pointer"
    >
      <div className="size-10 rounded-lg flex items-center justify-center shrink-0 font-bold bg-muted">
        {summary.name[0]?.toUpperCase() ?? '?'}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate">{summary.name}</p>
        {summary.next_match_at ? (
          <>
            <p className="text-sm text-muted-foreground">
              Next match {formatDate(summary.next_match_at)}
            </p>
            {summary.next_match_has_lineup ? (
              <p className="text-sm text-muted-foreground">Lineup ready</p>
            ) : (
              <p className="text-sm text-amber-700 dark:text-amber-400">Lineup not picked</p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No match planned</p>
        )}
      </div>

      <div onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={`Remove ${summary.name} from your teams`}
            >
              <XIcon className="size-3.5" />
            </Button>
          }
          title="Remove from your teams?"
          description={
            <>
              <span className="font-medium text-foreground">{summary.name}</span> will be removed
              from this list. You can still reach it via its link.
            </>
          }
          confirmLabel="Remove"
          onConfirm={onRemove}
        />
      </div>
    </div>
  )
}
