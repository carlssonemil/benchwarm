import type { PlayerWithBank } from '@/types/database'

export interface SelectionResult {
  guaranteed: PlayerWithBank[]
  picked: PlayerWithBank[]     // randomly selected from pool
  notPicked: PlayerWithBank[]  // available but not selected
  spinNeeded: boolean
}

/**
 * Exact chance of being drawn when `slots` players are picked one at a time from the pool,
 * each pick weighted by bank_entries. Players with equal entries have equal chances, so the
 * result is keyed by bank_entries.
 */
export function chanceByEntries(
  pool: Pick<PlayerWithBank, 'bank_entries'>[],
  slots: number,
): Map<number, number> {
  const weights = [...new Set(pool.map(p => p.bank_entries))]
  const counts = weights.map(w => pool.filter(p => p.bank_entries === w).length)
  const memo = new Map<string, number[]>()

  // Expected number of picks from each weight group, given who is still in the pool
  function expectedPicks(left: number[]): number[] {
    const remaining = left.reduce((a, b) => a + b, 0)
    if (remaining === 0 || pool.length - remaining >= slots) return left.map(() => 0)

    const key = left.join()
    const cached = memo.get(key)
    if (cached) return cached

    const entries = left.reduce((sum, n, i) => sum + n * weights[i], 0)
    const expected = left.map(() => 0)
    left.forEach((n, i) => {
      if (n === 0) return
      const chance = (n * weights[i]) / entries
      const rest = expectedPicks(left.map((m, j) => (j === i ? m - 1 : m)))
      rest.forEach((e, j) => { expected[j] += chance * (e + (j === i ? 1 : 0)) })
    })

    memo.set(key, expected)
    return expected
  }

  const expected = expectedPicks(counts)
  return new Map(weights.map((w, i) => [w, expected[i] / counts[i]]))
}

/**
 * Runs the weighted selection algorithm per section 9 of the plan.
 * Pure function — no side effects, safe to call repeatedly for re-picks.
 */
export function runSelection(
  availablePlayers: PlayerWithBank[],
  matchSize: number,
): SelectionResult {
  const guaranteed = availablePlayers.filter(p => p.is_guaranteed)
  const nonGuaranteed = availablePlayers.filter(p => !p.is_guaranteed)

  const slotsRemaining = matchSize - guaranteed.length

  // Fewer available than matchSize — everyone plays, no spin needed
  if (availablePlayers.length <= matchSize) {
    return { guaranteed, picked: nonGuaranteed, notPicked: [], spinNeeded: false }
  }

  // Guaranteed players alone fill or exceed matchSize
  if (slotsRemaining <= 0) {
    return {
      guaranteed: guaranteed.slice(0, matchSize),
      picked: [],
      notPicked: [...nonGuaranteed, ...guaranteed.slice(matchSize)],
      spinNeeded: false,
    }
  }

  // Not enough non-guaranteed players to need a spin
  if (nonGuaranteed.length <= slotsRemaining) {
    return { guaranteed, picked: nonGuaranteed, notPicked: [], spinNeeded: false }
  }

  // Build weighted pool: each player appears bank_entries times
  const pool: PlayerWithBank[] = []
  for (const player of nonGuaranteed) {
    for (let i = 0; i < player.bank_entries; i++) {
      pool.push(player)
    }
  }

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }

  // Pick unique players until slots are filled
  const picked: PlayerWithBank[] = []
  const pickedIds = new Set<string>()

  for (const entry of pool) {
    if (pickedIds.has(entry.id)) continue
    picked.push(entry)
    pickedIds.add(entry.id)
    if (picked.length >= slotsRemaining) break
  }

  const notPicked = nonGuaranteed.filter(p => !pickedIds.has(p.id))

  return { guaranteed, picked, notPicked, spinNeeded: true }
}
