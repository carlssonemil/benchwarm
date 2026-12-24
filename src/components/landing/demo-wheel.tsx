'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { DemoNames } from './demo-names'
import { SpinningWheel, type SpinningWheelHandle } from '@/components/team/wheel/spinning-wheel'
import { PLAYER_COLORS } from '@/lib/constants'
import type { FirstLineup } from '@/types/database'

export interface DemoPlayer {
  id: number
  name: string
  /** Matches missed in a row. Same rule as the real app: one doubles the slice, two guarantees a spot. */
  misses: number
}

const DEMO_NAMES = ['Alex', 'Jordan', 'Sam', 'Max', 'Riley', 'Casey']
const DEMO_SPOTS = 4

const listFormat = new Intl.ListFormat('en-GB')

function listNames(players: DemoPlayer[]): string {
  return players.length > 5
    ? `${players.length} players`
    : listFormat.format(players.map(p => p.name.trim()))
}

function pickWeighted(pool: DemoPlayer[]): DemoPlayer {
  const tickets = pool.flatMap(p => Array<DemoPlayer>(1 + p.misses).fill(p))
  return tickets[Math.floor(Math.random() * tickets.length)]
}

interface DemoWheelProps {
  onSave: (lineup: FirstLineup) => void
}

/** A working draw for visitors. Nothing is stored until they save it as a team. */
export function DemoWheel({ onSave }: DemoWheelProps) {
  const wheelRef = useRef<SpinningWheelHandle>(null)

  const [players, setPlayers] = useState<DemoPlayer[]>(() =>
    DEMO_NAMES.map((name, id) => ({ id, name, misses: 0 })),
  )
  const [spots, setSpots] = useState(DEMO_SPOTS)
  const [week, setWeek] = useState(1)
  const [drawnIds, setDrawnIds] = useState<number[]>([]) // includes who the current spin lands on
  const [isSpinning, setIsSpinning] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  // ── Derived draw state ───────────────────────────────────────────────────
  const active = useMemo(() => players.filter(p => p.name.trim()), [players])
  const canSpin = active.length >= 2
  const slots = Math.max(1, Math.min(spots, active.length - 1))

  const guaranteed = active.filter(p => p.misses >= 2).slice(0, slots)
  const landedIds = isSpinning ? drawnIds.slice(0, -1) : drawnIds
  const playing = active.filter(p => guaranteed.includes(p) || landedIds.includes(p.id))
  const sittingOut = active.filter(p => !playing.includes(p))
  const spotsLeft = slots - playing.length
  const isDone = canSpin && spotsLeft === 0

  const lastDrawn = active.find(p => p.id === drawnIds.at(-1))
  const hasOwnNames = active.some(p => !DEMO_NAMES.includes(p.name.trim()))

  // The latest winner stays on the wheel until the next spin
  const segments = useMemo(() => {
    const removed = drawnIds.slice(0, -1)
    const pool = active.filter(p => p.misses < 2 && !removed.includes(p.id))
    const total = pool.reduce((sum, p) => sum + 1 + p.misses, 0)
    return pool.map(p => ({
      id: String(p.id),
      name: p.name.trim(),
      color: PLAYER_COLORS[p.id % PLAYER_COLORS.length],
      arc: ((1 + p.misses) / total) * 2 * Math.PI,
    }))
  }, [active, drawnIds])

  // Runs after the wheel has re-rendered without the previous winner
  useEffect(() => {
    if (isSpinning) wheelRef.current?.spin(String(drawnIds.at(-1)))
  }, [drawnIds, isSpinning])

  const handleSpinEnd = useCallback(() => setIsSpinning(false), [])

  // ── Handlers ─────────────────────────────────────────────────────────────
  function handleSpin() {
    const pool = active.filter(p => p.misses < 2 && !drawnIds.includes(p.id))
    setIsEditing(false)
    setDrawnIds([...drawnIds, pickWeighted(pool).id])
    setIsSpinning(true)
  }

  function handleEdit() {
    setPlayers(players.map(p => ({ ...p, misses: 0 })))
    setDrawnIds([])
    setWeek(1)
    setIsEditing(true)
  }

  function handleNextWeek() {
    setPlayers(active.map(p => ({ ...p, misses: playing.includes(p) ? 0 : p.misses + 1 })))
    setDrawnIds([])
    setWeek(week + 1)
  }

  // ── Copy ─────────────────────────────────────────────────────────────────
  let status = `${slots} ${slots === 1 ? 'spot' : 'spots'} to fill`
  if (!canSpin) {
    status = 'Add at least two players'
  } else if (isSpinning) {
    status = 'Spinning…'
  } else if (isDone) {
    status = `${listNames(playing)} ${playing.length === 1 ? 'plays' : 'play'}`
  } else if (lastDrawn) {
    status = `${lastDrawn.name.trim()} plays! ${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left`
  } else if (guaranteed.length > 0) {
    status = `Week ${week}: ${listNames(guaranteed)} ${guaranteed.length === 1 ? 'is' : 'are'} guaranteed a spot`
  } else if (week > 1) {
    const missed = active.filter(p => p.misses > 0)
    status = `Week ${week}: ${listNames(missed)} got a bigger slice`
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-sm">
      <div className="w-full max-w-85">
        <SpinningWheel ref={wheelRef} segments={segments} onSpinEnd={handleSpinEnd} />
      </div>

      <p aria-live="polite" className="font-semibold text-center text-balance">{status}</p>

      {!isDone && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            size="lg"
            className="px-5 bg-amber-500 text-amber-950 hover:bg-amber-400"
            onClick={handleSpin}
            disabled={isSpinning || !canSpin}
          >
            {lastDrawn && !isSpinning ? 'Spin again' : 'Spin the wheel'}
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="px-4"
            onClick={isEditing ? () => setIsEditing(false) : handleEdit}
            disabled={isSpinning}
          >
            {isEditing ? 'Done' : hasOwnNames ? 'Edit names' : 'Use your own names'}
          </Button>
        </div>
      )}

      {isEditing && (
        <DemoNames
          players={players}
          onPlayersChange={setPlayers}
          spots={slots}
          maxSpots={Math.max(1, active.length - 1)}
          onSpotsChange={setSpots}
        />
      )}

      {isDone && (
        <div className="flex flex-col gap-4 w-full rounded-xl border bg-card p-4">
          <div className="flex flex-col gap-1">
            <p className="font-semibold">
              {listNames(sittingOut)} {sittingOut.length === 1 ? 'sits' : 'sit'} out
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {hasOwnNames
                ? 'Save the team and Benchwarm remembers, so they get a better chance next time.'
                : 'They get a better chance next week. Add your own names to save a team.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {hasOwnNames ? (
              <Button
                size="lg"
                className="flex-1 px-4"
                onClick={() => onSave({
                  matchSize: slots,
                  players: active.map(p => ({ name: p.name.trim(), isPlaying: playing.includes(p) })),
                })}
              >
                Save this team
              </Button>
            ) : (
              <Button size="lg" className="flex-1 px-4" onClick={handleEdit}>
                Use your own names
              </Button>
            )}

            <Button variant="outline" size="lg" className="px-4" onClick={handleNextWeek}>
              See next week
            </Button>

            {hasOwnNames && (
              <Button variant="ghost" size="lg" className="w-full" onClick={handleEdit}>
                Edit names and redraw
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
