'use client'

import { useTransition, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { GuaranteedBadge } from './guaranteed-badge'
import { assignPlayersToPlannedMatch } from '@/actions/match-actions'
import { useGifRecorder, type SpinRecord } from '@/components/team/wheel/use-gif-recorder'
import { downloadBlob } from '@/lib/download'
import { toast } from 'sonner'
import { ArrowLeftIcon, DownloadIcon, LoaderCircleIcon, RotateCcwIcon, SaveIcon } from 'lucide-react'
import { PlayerAvatar } from '@/components/player-avatar'
import type { PlayerWithBank } from '@/types/database'
import type { SelectionResult } from '@/lib/selection'

interface ResultsStepProps {
  slug: string
  getPinHash: () => string | null
  matchId: string
  bankedPlayers: PlayerWithBank[]
  unavailablePlayers: PlayerWithBank[]
  selection: SelectionResult
  spins: SpinRecord[]
  /** Leaves this step. Discards the drawn lineup when a spin was needed. */
  onBack: () => void
  onSaved: () => void
  stepIndicator?: React.ReactNode
}

/** What missing this match does to a player's chances in the next one. */
function nextTimeLabel(player: PlayerWithBank): string {
  return player.consecutive_sit_outs + 1 >= 2 ? 'Guaranteed next time' : 'Bigger slice next time'
}

export function ResultsStep({
  slug,
  getPinHash,
  matchId,
  bankedPlayers,
  unavailablePlayers,
  selection,
  spins,
  onBack,
  onSaved,
  stepIndicator,
}: ResultsStepProps) {
  const [isPending, startTransition] = useTransition()
  const { generateGif, gifBlob, isEncoding } = useGifRecorder()

  useEffect(() => {
    generateGif(spins, 280)
  }, [generateGif, spins])

  const selectedIds = new Set([
    ...selection.guaranteed.map(p => p.id),
    ...selection.picked.map(p => p.id),
  ])
  const guaranteedIds = new Set(selection.guaranteed.map(p => p.id))

  function handleSave() {
    startTransition(async () => {
      const pinHash = getPinHash()
      if (!pinHash) {
        toast.error('Admin session expired. Please re-authenticate.')
        return
      }

      // Build full player record: available (selected or sitting out) + unavailable
      const players = [
        ...bankedPlayers.map(p => ({
          playerId: p.id,
          wasAvailable: true,
          wasSelected: selectedIds.has(p.id),
          bankEntriesAtSpin: p.bank_entries,
          wasGuaranteed: guaranteedIds.has(p.id),
        })),
        ...unavailablePlayers.map(p => ({
          playerId: p.id,
          wasAvailable: false,
          wasSelected: false,
          bankEntriesAtSpin: 0,
          wasGuaranteed: false,
        })),
      ]

      const result = await assignPlayersToPlannedMatch(slug, pinHash, { matchId, players })

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Lineup saved!')
        onSaved()
      }
    })
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Playing */}
      <Section label={`Playing (${selectedIds.size})`}>
        {selection.guaranteed.map(p => (
          <ResultRow key={p.id} player={p}>
            <GuaranteedBadge streak={p.consecutive_sit_outs} />
          </ResultRow>
        ))}
        {selection.picked.map(p => (
          <ResultRow key={p.id} player={p}>
            {selection.spinNeeded && (
              <Badge className="text-xs bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                Picked
              </Badge>
            )}
          </ResultRow>
        ))}
      </Section>

      {/* Sitting out */}
      {selection.notPicked.length > 0 && (
        <Section label={`Sitting out (${selection.notPicked.length})`}>
          {selection.notPicked.map(p => (
            <ResultRow key={p.id} player={p} muted>
              <span className="text-xs text-muted-foreground">{nextTimeLabel(p)}</span>
            </ResultRow>
          ))}
        </Section>
      )}

      {/* Unavailable */}
      {unavailablePlayers.length > 0 && (
        <Section label={`Can't play (${unavailablePlayers.length})`}>
          {unavailablePlayers.map(p => (
            <ResultRow key={p.id} player={p} muted>
              <span className="text-xs text-muted-foreground">{nextTimeLabel(p)}</span>
            </ResultRow>
          ))}
        </Section>
      )}

      {spins.length > 0 && (
        <Button
          variant="outline"
          disabled={isEncoding || !gifBlob}
          onClick={() => {
            if (gifBlob) downloadBlob(gifBlob, 'benchwarm-lineup.gif')
          }}
          className="self-center gap-2"
        >
          {isEncoding
            ? <><LoaderCircleIcon className="size-4 animate-spin" /> Creating GIF…</>
            : <><DownloadIcon className="size-4" /> Download GIF</>
          }
        </Button>
      )}

      <div className="relative flex items-center justify-between pt-2">
        {selection.spinNeeded ? (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" disabled={isPending}>
                <RotateCcwIcon />
                Draw again
              </Button>
            }
            title="Draw a new lineup?"
            description="This throws away the lineup you just drew and starts over."
            confirmLabel="Draw again"
            onConfirm={onBack}
          />
        ) : (
          <Button variant="ghost" onClick={onBack} disabled={isPending}>
            <ArrowLeftIcon />
            Back
          </Button>
        )}

        <div className="absolute left-1/2 -translate-x-1/2">{stepIndicator}</div>

        <Button onClick={handleSave} disabled={isPending}>
          <SaveIcon className="size-3.5" />
          {isPending ? 'Saving…' : 'Save lineup'}
        </Button>
      </div>
    </div>
  )
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  )
}

function ResultRow({
  player,
  children,
  muted = false,
}: {
  player: PlayerWithBank
  children: React.ReactNode
  muted?: boolean
}) {
  return (
    <div className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-muted/50">
      <div className="flex items-center gap-2">
        <PlayerAvatar player={player} size="sm" className={muted ? 'opacity-40' : undefined} />
        <span className={`text-sm ${muted ? 'text-muted-foreground' : ''}`}>{player.name}</span>
      </div>
      {children}
    </div>
  )
}
