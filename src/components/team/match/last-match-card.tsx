import { Card } from '@/components/ui/card'
import { LineupGroup } from './lineup-group'
import type { MatchWithPlayers } from '@/types/database'

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/** Read-only recap of a played match. The History tab has the editable version. */
export function LastMatchCard({ match }: { match: MatchWithPlayers }) {
  const played = match.players.filter(p => (p.was_selected && !p.was_no_show) || p.was_replacement)
  const satOut = match.players.filter(p => p.was_available && !p.was_selected && !p.was_replacement)
  const noShows = match.players.filter(p => p.was_no_show)
  const away = match.players.filter(p => !p.was_available && !p.was_replacement)

  return (
    <Card className="gap-4 px-5 py-5 sm:px-6">
      <div className="flex flex-col gap-0.5">
        <p className="font-semibold">{match.title || formatDate(match.played_at)}</p>
        {match.title && <p className="text-xs text-muted-foreground">{formatDate(match.played_at)}</p>}
      </div>

      <LineupGroup label="Played" players={played.map(p => p.player)} />
      <LineupGroup label="Sat out" muted players={satOut.map(p => p.player)} />
      <LineupGroup label="No-show" muted players={noShows.map(p => p.player)} />
      <LineupGroup label="Couldn't play" muted players={away.map(p => p.player)} />
    </Card>
  )
}
