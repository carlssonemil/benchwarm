'use client'

import { useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircleIcon } from 'lucide-react'
import { ChanceList } from './chance-list'
import { LineupGroup } from './lineup-group'
import { MatchMenu } from './match-menu'
import { SpinningWheel } from '@/components/team/wheel/spinning-wheel'
import { buildSegments } from '@/components/team/wheel/wheel-canvas'
import type { MatchWithPlayers, PlayerWithBank } from '@/types/database'

interface NextMatchCardProps {
  match: MatchWithPlayers
  /** All active players, with their entries for this match. */
  bankedPlayers: PlayerWithBank[]
  matchSize: number
  isAdmin: boolean
  onPickLineup: () => void
  onComplete: () => Promise<void>
  onDelete: () => Promise<void>
  onEdit: () => void
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/** Matches are titled with their date unless someone names them (see PlanMatchDialog). */
function isDateTitle(match: MatchWithPlayers) {
  return match.title === new Date(match.played_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function NextMatchCard({
  match,
  bankedPlayers,
  matchSize,
  isAdmin,
  onPickLineup,
  onComplete,
  onDelete,
  onEdit,
}: NextMatchCardProps) {
  const [isCompleting, setIsCompleting] = useState(false)

  const hasLineup = match.players.length > 0
  const isMatchDay = new Date(match.played_at) <= new Date() // today or earlier

  async function handleComplete() {
    setIsCompleting(true)
    try {
      await onComplete()
    } finally {
      setIsCompleting(false)
    }
  }

  const status = hasLineup ? 'Lineup ready' : 'Lineup not picked yet'

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-start justify-between gap-2 px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Next match</p>
          <h2 className="text-2xl font-bold tracking-tight">{formatDate(match.played_at)}</h2>
          <p className="text-sm text-muted-foreground">
            {match.title && !isDateTitle(match) ? `${match.title}. ${status}` : status}
          </p>
        </div>

        {isAdmin && (
          <MatchMenu
            hasLineup={hasLineup}
            isCompleting={isCompleting}
            onPickLineup={onPickLineup}
            onEdit={onEdit}
            onComplete={handleComplete}
            onDelete={onDelete}
          />
        )}
      </div>

      {hasLineup ? (
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          <LineupGroup label="Playing" players={match.players.filter(p => p.was_selected).map(p => p.player)} />
          <LineupGroup label="Sitting out" muted players={match.players.filter(p => p.was_available && !p.was_selected).map(p => p.player)} />
          <LineupGroup label="Can't play" muted players={match.players.filter(p => !p.was_available).map(p => p.player)} />

          {isAdmin && isMatchDay && (
            <Button size="lg" className="self-start px-4" onClick={handleComplete} disabled={isCompleting}>
              <CheckCircleIcon />
              {isCompleting ? 'Completing…' : 'Mark as played'}
            </Button>
          )}
        </div>
      ) : (
        <Chances
          bankedPlayers={bankedPlayers}
          matchSize={matchSize}
          onPickLineup={isAdmin ? onPickLineup : undefined}
        />
      )}
    </Card>
  )
}

function Chances({
  bankedPlayers,
  matchSize,
  onPickLineup,
}: {
  bankedPlayers: PlayerWithBank[]
  matchSize: number
  onPickLineup?: () => void
}) {
  const segments = useMemo(
    () => buildSegments(bankedPlayers.filter(p => !p.is_guaranteed)),
    [bankedPlayers],
  )
  const everyoneFits = bankedPlayers.length <= matchSize

  return (
    <div className="grid sm:grid-cols-2">
      <div className="flex flex-col items-center justify-center gap-5 p-5 sm:p-6">
        {!everyoneFits && segments.length > 0 && (
          <div className="w-full max-w-72">
            <SpinningWheel segments={segments} />
          </div>
        )}

        {onPickLineup && (
          <Button
            size="lg"
            className="w-full bg-amber-500 text-amber-950 hover:bg-amber-400"
            onClick={onPickLineup}
          >
            Pick the lineup
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 px-2 pb-4 sm:py-6 sm:pr-3 sm:pl-0">
        <div className="px-3">
          <h3 className="font-semibold">Chance to play</h3>
          <p className="text-sm text-muted-foreground">
            {everyoneFits
              ? `There's room for everyone, with ${matchSize} spots.`
              : `${bankedPlayers.length} players for ${matchSize} spots, if everyone can make it.`}
          </p>
        </div>

        <ChanceList players={bankedPlayers} matchSize={matchSize} />
      </div>
    </div>
  )
}
