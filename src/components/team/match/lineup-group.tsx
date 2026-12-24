import { PlayerAvatar } from '@/components/player-avatar'
import type { Player } from '@/types/database'

interface LineupGroupProps {
  label: string
  players: Player[]
  /** Dims players who aren't playing. */
  muted?: boolean
}

/** A labelled row of players. Renders nothing when there are none. */
export function LineupGroup({ label, players, muted = false }: LineupGroupProps) {
  if (players.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-x-3 gap-y-2">
        {players.map(player => (
          <span
            key={player.id}
            className={`inline-flex items-center gap-1.5 text-sm ${muted ? 'text-muted-foreground' : 'font-medium'}`}
          >
            <PlayerAvatar player={player} size="sm" className={muted ? 'opacity-40' : undefined} />
            {player.name}
          </span>
        ))}
      </div>
    </div>
  )
}
