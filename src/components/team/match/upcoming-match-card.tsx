'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { UsersIcon, CheckCircleIcon } from 'lucide-react'
import { MatchMenu } from './match-menu'
import { PlayerAvatar } from '@/components/player-avatar'
import type { MatchWithPlayers } from '@/types/database'

interface UpcomingMatchCardProps {
  match: MatchWithPlayers
  isAdmin: boolean
  onAssignPlayers: (match: MatchWithPlayers) => void
  onComplete: (matchId: string) => Promise<void>
  onDelete: (matchId: string) => Promise<void>
  onEdit: (match: MatchWithPlayers) => void
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function UpcomingMatchCard({
  match,
  isAdmin,
  onAssignPlayers,
  onComplete,
  onDelete,
  onEdit,
}: UpcomingMatchCardProps) {
  const [isCompleting, setIsCompleting] = useState(false)

  const playing = match.players.filter(p => p.was_selected)
  const hasPlayers = match.players.length > 0
  const isMatchDay = new Date(match.played_at) <= new Date() // today or earlier

  async function handleComplete() {
    setIsCompleting(true)
    try {
      await onComplete(match.id)
    } finally {
      setIsCompleting(false)
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <p className="font-semibold text-sm">{match.title || formatDate(match.played_at)}</p>
            {match.title && (
              <p className="text-xs text-muted-foreground">{formatDate(match.played_at)}</p>
            )}
          </div>

          {isAdmin && (
            <MatchMenu
              hasLineup={hasPlayers}
              isCompleting={isCompleting}
              onPickLineup={() => onAssignPlayers(match)}
              onEdit={() => onEdit(match)}
              onComplete={handleComplete}
              onDelete={() => onDelete(match.id)}
            />
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {!hasPlayers ? (
          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5">
            <p className="text-xs text-muted-foreground">No lineup yet</p>
            {isAdmin && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1.5"
                onClick={() => onAssignPlayers(match)}
              >
                <UsersIcon className="size-3" />
                Pick lineup
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-x-3 gap-y-2">
            {playing.map(p => (
              <span key={p.player.id} className="inline-flex items-center gap-1.5 text-sm font-medium">
                <PlayerAvatar player={p.player} size="sm" />
                {p.player.name}
              </span>
            ))}
          </div>
        )}

        {isAdmin && hasPlayers && isMatchDay && (
          <Button
            size="sm"
            variant="outline"
            className="self-start"
            onClick={handleComplete}
            disabled={isCompleting}
          >
            <CheckCircleIcon className="size-3.5" />
            {isCompleting ? 'Completing…' : 'Mark as played'}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
