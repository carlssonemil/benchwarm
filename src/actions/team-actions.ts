'use server'

import { revalidatePath } from 'next/cache'
import { sql } from '@/lib/db'
import { requirePin } from '@/lib/pin'
import type { FirstLineup, Team, TeamSummary } from '@/types/database'

function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  const suffix = Math.random().toString(36).slice(2, 6)
  return `${base}-${suffix}`
}

export async function createTeam(data: {
  name: string
  slug: string
  pinHash: string
  matchSize: number
  recoveryTokenHash: string
  /** Also creates these players, a first season and a match today with this lineup. */
  players?: FirstLineup['players']
}): Promise<{ slug?: string; error?: string }> {
  const { name, slug, pinHash, matchSize, recoveryTokenHash } = data
  const players = (data.players ?? []).map(p => ({ ...p, id: crypto.randomUUID(), name: p.name.trim() }))

  if (!name.trim()) return { error: 'Team name is required.' }
  if (!/^[a-z0-9-]+$/.test(slug)) return { error: 'Slug may only contain lowercase letters, numbers, and hyphens.' }
  if (matchSize < 1 || matchSize > 22) return { error: 'Match size must be between 1 and 22.' }
  if (players.length > 50) return { error: 'A team can start with at most 50 players.' }
  if (players.some(p => !p.name || p.name.length > 60)) return { error: 'Player names must be 1 to 60 characters.' }

  const existing = await sql`SELECT id FROM teams WHERE slug = ${slug}`
  if (existing.length > 0) return { error: 'That slug is already taken. Try a different team name or edit the slug.' }

  const teamId = crypto.randomUUID()
  const insertTeam = sql`
    INSERT INTO teams (id, name, slug, admin_pin_hash, match_size, recovery_token_hash)
    VALUES (${teamId}, ${name.trim()}, ${slug}, ${pinHash}, ${matchSize}, ${recoveryTokenHash})
  `

  if (players.length === 0) {
    await insertTeam
    return { slug }
  }

  const seasonId = crypto.randomUUID()
  const matchId = crypto.randomUUID()
  const playerIds = players.map(p => p.id)

  await sql.transaction([
    insertTeam,
    // The roster is ordered by created_at, so space the rows out to keep the given order
    sql`
      INSERT INTO players (id, team_id, name, created_at)
      SELECT p.id, ${teamId}::uuid, p.name, now() + p.position * interval '1 millisecond'
      FROM unnest(${playerIds}::uuid[], ${players.map(p => p.name)}::text[])
        WITH ORDINALITY AS p(id, name, position)
    `,
    sql`INSERT INTO seasons (id, team_id, name) VALUES (${seasonId}, ${teamId}, 'Season 1')`,
    sql`
      INSERT INTO matches (id, season_id, team_id, played_at, status)
      VALUES (${matchId}, ${seasonId}, ${teamId}, CURRENT_DATE, 'planned')
    `,
    sql`
      INSERT INTO match_players (match_id, player_id, was_selected)
      SELECT ${matchId}::uuid, p.id, p.is_playing
      FROM unnest(${playerIds}::uuid[], ${players.map(p => p.isPlaying)}::boolean[]) AS p(id, is_playing)
    `,
  ])

  return { slug }
}

export async function getTeamsSummary(slugs: string[]): Promise<TeamSummary[]> {
  if (slugs.length === 0) return []
  const rows = await sql`
    SELECT
      t.slug,
      t.name,
      next.played_at::text AS next_match_at,
      EXISTS (SELECT 1 FROM match_players mp WHERE mp.match_id = next.id) AS next_match_has_lineup
    FROM teams t
    LEFT JOIN LATERAL (
      SELECT id, played_at FROM matches
      WHERE team_id = t.id AND status = 'planned'
      ORDER BY played_at, created_at
      LIMIT 1
    ) next ON true
    WHERE t.slug = ANY(${slugs})
  `
  return rows as TeamSummary[]
}

export async function getTeamBySlug(slug: string): Promise<Team | null> {
  const rows = await sql`SELECT * FROM teams WHERE slug = ${slug} LIMIT 1`
  return (rows[0] as Team) ?? null
}

export async function verifyTeamPin(slug: string, pinHash: string): Promise<boolean> {
  const rows = await sql`SELECT admin_pin_hash FROM teams WHERE slug = ${slug} LIMIT 1`
  if (rows.length === 0) return false
  return (rows[0] as { admin_pin_hash: string }).admin_pin_hash === pinHash
}

export async function updateTeamSettings(
  slug: string,
  pinHash: string,
  data: {
    name: string
    matchSize: number
    newPinHash?: string
    logoUrl?: string
  },
): Promise<{ error?: string }> {
  try {
    await requirePin(slug, pinHash)
  } catch {
    return { error: 'Unauthorized.' }
  }

  const { name, matchSize, newPinHash, logoUrl } = data

  if (!name.trim()) return { error: 'Team name is required.' }
  if (matchSize < 1 || matchSize > 22) return { error: 'Match size must be between 1 and 22.' }

  if (logoUrl) {
    try { new URL(logoUrl) } catch { return { error: 'Logo URL must be a valid URL.' } }
  }

  const logoValue = logoUrl?.trim() || null

  if (newPinHash) {
    await sql`
      UPDATE teams
      SET name = ${name.trim()}, match_size = ${matchSize}, admin_pin_hash = ${newPinHash}, logo_url = ${logoValue}
      WHERE slug = ${slug}
    `
  } else {
    await sql`
      UPDATE teams
      SET name = ${name.trim()}, match_size = ${matchSize}, logo_url = ${logoValue}
      WHERE slug = ${slug}
    `
  }

  revalidatePath(`/team/${slug}`)
  return {}
}

export async function resetAdminPin(
  slug: string,
  tokenHash: string,
  newPinHash: string,
): Promise<{ error?: string }> {
  const rows = await sql`
    SELECT recovery_token_hash FROM teams WHERE slug = ${slug} LIMIT 1
  `
  const stored = (rows[0] as { recovery_token_hash: string | null } | undefined)
    ?.recovery_token_hash

  if (!stored) {
    return { error: 'No recovery code has been set for this team. Contact your database admin.' }
  }
  if (stored !== tokenHash) {
    return { error: 'Incorrect recovery code.' }
  }

  await sql`UPDATE teams SET admin_pin_hash = ${newPinHash} WHERE slug = ${slug}`

  revalidatePath(`/team/${slug}`)
  return {}
}

export async function updateRecoveryToken(
  slug: string,
  pinHash: string,
  newTokenHash: string,
): Promise<{ error?: string }> {
  try {
    await requirePin(slug, pinHash)
  } catch {
    return { error: 'Unauthorized.' }
  }

  await sql`UPDATE teams SET recovery_token_hash = ${newTokenHash} WHERE slug = ${slug}`

  revalidatePath(`/team/${slug}`)
  return {}
}
