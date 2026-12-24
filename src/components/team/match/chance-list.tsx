import { GuaranteedBadge } from './guaranteed-badge'
import { PlayerAvatar } from '@/components/player-avatar'
import { chanceByEntries } from '@/lib/selection'
import type { PlayerWithBank } from '@/types/database'

interface ChanceListProps {
  players: PlayerWithBank[]
  matchSize: number
}

/** Every player's chance to play if exactly these players are available. */
export function ChanceList({ players, matchSize }: ChanceListProps) {
  const byName = [...players].sort((a, b) => a.name.localeCompare(b.name))
  const guaranteed = byName.filter(p => p.is_guaranteed)
  const inPool = byName.filter(p => !p.is_guaranteed)
  const chances = chanceByEntries(inPool, Math.max(0, matchSize - guaranteed.length))

  return (
    <div className="flex flex-col gap-0.5">
      {guaranteed.map(player => (
        <PlayerChanceRow
          key={player.id}
          player={player}
          reason={`Missed ${player.consecutive_sit_outs} matches in a row`}
        >
          <GuaranteedBadge streak={player.consecutive_sit_outs} />
        </PlayerChanceRow>
      ))}

      {inPool.map(player => (
        <PlayerChanceRow
          key={player.id}
          player={player}
          reason={player.consecutive_sit_outs > 0 ? 'Missed the last match' : undefined}
        >
          <span className="text-sm font-medium tabular-nums">
            {Math.round((chances.get(player.bank_entries) ?? 0) * 100)}%
          </span>
        </PlayerChanceRow>
      ))}
    </div>
  )
}

function PlayerChanceRow({
  player,
  reason,
  children,
}: {
  player: PlayerWithBank
  reason?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-2 justify-between rounded-lg px-3 py-2 min-h-12 hover:bg-muted/50">
      <div className="flex items-center gap-2 min-w-0">
        <PlayerAvatar player={player} size="sm" />
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium truncate">{player.name}</span>
          {reason && <span className="text-xs text-muted-foreground">{reason}</span>}
        </div>
      </div>
      {children}
    </div>
  )
}
