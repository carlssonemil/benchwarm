'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MinusIcon, PlusIcon, XIcon } from 'lucide-react'
import type { DemoPlayer } from './demo-wheel'

const MAX_PLAYERS = 20

interface DemoNamesProps {
  players: DemoPlayer[]
  onPlayersChange: (players: DemoPlayer[]) => void
  spots: number
  maxSpots: number
  onSpotsChange: (spots: number) => void
}

export function DemoNames({ players, onPlayersChange, spots, maxSpots, onSpotsChange }: DemoNamesProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const [focusId, setFocusId] = useState(players[0]?.id) // focused when its input appears

  function handleAdd() {
    if (players.length >= MAX_PLAYERS) return
    const id = Math.max(-1, ...players.map(p => p.id)) + 1
    onPlayersChange([...players, { id, name: '', misses: 0 }])
    setFocusId(id)
  }

  // Enter moves to the next name, and adds one at the end of the list
  function handleKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    const next = listRef.current?.querySelectorAll('input')[index + 1]
    if (next) next.focus()
    else handleAdd()
  }

  return (
    <div className="flex flex-col gap-3 w-full rounded-xl border bg-card p-4">
      <div ref={listRef} className="grid grid-cols-2 gap-2">
        {players.map((player, index) => (
          <div key={player.id} className="relative">
            <Input
              aria-label={`Player ${index + 1}`}
              placeholder="Name"
              maxLength={60}
              autoComplete="off"
              autoFocus={player.id === focusId}
              className="h-10 pr-9"
              value={player.name}
              onFocus={e => e.target.select()}
              onKeyDown={e => handleKeyDown(e, index)}
              onChange={e => onPlayersChange(
                players.map(p => (p.id === player.id ? { ...p, name: e.target.value } : p)),
              )}
            />

            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute right-1 top-1 text-muted-foreground"
              aria-label={`Remove ${player.name.trim() || `player ${index + 1}`}`}
              onClick={() => onPlayersChange(players.filter(p => p.id !== player.id))}
            >
              <XIcon className="size-3.5" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          Spots
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Fewer spots"
            disabled={spots <= 1}
            onClick={() => onSpotsChange(spots - 1)}
          >
            <MinusIcon />
          </Button>
          <span className="min-w-5 text-center font-semibold tabular-nums">{spots}</span>
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="More spots"
            disabled={spots >= maxSpots}
            onClick={() => onSpotsChange(spots + 1)}
          >
            <PlusIcon />
          </Button>
        </div>

        <Button
          variant="secondary"
          size="lg"
          className="px-3.5"
          disabled={players.length >= MAX_PLAYERS}
          onClick={handleAdd}
        >
          <PlusIcon />
          Add player
        </Button>
      </div>
    </div>
  )
}
