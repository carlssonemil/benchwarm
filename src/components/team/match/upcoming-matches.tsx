'use client'

import { useCallback, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { PlusIcon, CalendarIcon } from 'lucide-react'
import { NextMatchCard } from './next-match-card'
import { UpcomingMatchCard } from './upcoming-match-card'
import { LastMatchCard } from './last-match-card'
import { PlanMatchDialog } from './plan-match-dialog'
import { EditPlannedMatchDialog } from './edit-planned-match-dialog'
import { MatchWizard } from './match-wizard'
import { NoShowDialog } from './no-show-dialog'
import {
  getPlannedMatchesWithPlayers,
  getMatchesWithPlayers,
  computePlayerBanks,
  completeMatch,
  deletePlannedMatch,
} from '@/actions/match-actions'
import { useAdmin } from '@/hooks/use-admin'
import { toast } from 'sonner'
import type { MatchWithPlayers, Player, PlayerWithBank, Season, Team } from '@/types/database'

interface MatchesData {
  planned: MatchWithPlayers[]
  bankedPlayers: PlayerWithBank[]
  lastMatch: MatchWithPlayers | undefined
}

interface UpcomingMatchesProps {
  team: Team
  initialSeasons: Season[]
  activePlayers: Player[]
  dataVersion: number
}

export function UpcomingMatches({ team, initialSeasons, activePlayers, dataVersion }: UpcomingMatchesProps) {
  const router = useRouter()
  const { isAdmin, getStoredPinHash } = useAdmin(team.slug)

  const activeSeason = initialSeasons.find(s => s.is_active) ?? null

  const activeSeasonId = activeSeason?.id

  const [data, setData] = useState<MatchesData | null>(null) // null until first load
  const [planOpen, setPlanOpen] = useState(false)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [noShowOpen, setNoShowOpen] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState<MatchWithPlayers | null>(null)
  const [completingMatch, setCompletingMatch] = useState<MatchWithPlayers | null>(null)

  const load = useCallback(async (): Promise<MatchesData> => {
    const [planned, bankedPlayers, played] = await Promise.all([
      getPlannedMatchesWithPlayers(team.id),
      activeSeasonId ? computePlayerBanks(activeSeasonId, activePlayers) : [],
      activeSeasonId ? getMatchesWithPlayers(activeSeasonId) : [],
    ])
    return { planned, bankedPlayers, lastMatch: played[0] }
  }, [team.id, activeSeasonId, activePlayers])

  useEffect(() => {
    let stale = false
    load()
      .then(fresh => { if (!stale) setData(fresh) })
      .catch(() => toast.error('Could not load matches.'))
    return () => { stale = true }
  }, [load, dataVersion])

  async function refresh() {
    setData(await load())
    router.refresh()
  }

  async function handleComplete(matchId: string) {
    const pinHash = getStoredPinHash()
    if (!pinHash) {
      toast.error('PIN required.')
      return
    }

    const result = await completeMatch(team.slug, pinHash, matchId)
    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success('Match marked as played!')

    // Refresh first so the match leaves the upcoming list, but keep its data for the no-show dialog
    const match = data?.planned.find(m => m.id === matchId)
    await refresh()

    if (match?.players.some(p => p.was_selected)) {
      setCompletingMatch(match)
      setNoShowOpen(true)
    }
  }

  async function handleDelete(matchId: string) {
    const pinHash = getStoredPinHash()
    if (!pinHash) {
      toast.error('PIN required.')
      return
    }

    const result = await deletePlannedMatch(team.slug, pinHash, matchId)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Match deleted.')
      await refresh()
    }
  }

  function handleAssignPlayers(match: MatchWithPlayers) {
    setSelectedMatch(match)
    setWizardOpen(true)
  }

  function handleEdit(match: MatchWithPlayers) {
    setSelectedMatch(match)
    setEditOpen(true)
  }

  if (!data) {
    return <div className="h-96 rounded-xl bg-muted animate-pulse" />
  }

  const { planned: [nextMatch, ...laterMatches], bankedPlayers, lastMatch } = data
  const canPlan = isAdmin && activeSeason !== null

  let emptyHint = 'Check back when a match has been planned.'
  if (canPlan) emptyHint = 'Plan one to see how likely everyone is to play.'
  else if (isAdmin) emptyHint = 'Start a new season in the Seasons tab to plan matches.'

  return (
    <div className="flex flex-col gap-8">
      {nextMatch ? (
        <NextMatchCard
          key={nextMatch.id}
          match={nextMatch}
          bankedPlayers={bankedPlayers}
          matchSize={team.match_size}
          isAdmin={isAdmin}
          onPickLineup={() => handleAssignPlayers(nextMatch)}
          onComplete={() => handleComplete(nextMatch.id)}
          onDelete={() => handleDelete(nextMatch.id)}
          onEdit={() => handleEdit(nextMatch)}
        />
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-4 py-12 text-center">
          <CalendarIcon className="size-8 text-muted-foreground/40" />
          <div className="flex flex-col gap-1">
            <p className="font-medium">No upcoming matches</p>
            <p className="text-sm text-muted-foreground">{emptyHint}</p>
          </div>
          {canPlan && (
            <Button onClick={() => setPlanOpen(true)}>
              <PlusIcon />
              Plan match
            </Button>
          )}
        </div>
      )}

      {nextMatch && (canPlan || laterMatches.length > 0) && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between min-h-9">
            <h2 className="font-semibold">Later</h2>
            {canPlan && (
              <Button variant="outline" size="sm" onClick={() => setPlanOpen(true)}>
                <PlusIcon className="size-3.5" />
                Plan match
              </Button>
            )}
          </div>

          {laterMatches.length === 0 && (
            <p className="text-sm text-muted-foreground">Nothing else planned yet.</p>
          )}
          {laterMatches.map(match => (
            <UpcomingMatchCard
              key={match.id}
              match={match}
              isAdmin={isAdmin}
              onAssignPlayers={handleAssignPlayers}
              onComplete={handleComplete}
              onDelete={handleDelete}
              onEdit={handleEdit}
            />
          ))}
        </section>
      )}

      {lastMatch && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Last match</h2>
          <LastMatchCard match={lastMatch} />
        </section>
      )}

      {/* Dialogs */}
      {activeSeason && (
        <PlanMatchDialog
          open={planOpen}
          onOpenChange={setPlanOpen}
          team={team}
          activeSeason={activeSeason}
          getPinHash={getStoredPinHash}
          onCreated={refresh}
        />
      )}

      {activeSeason && selectedMatch && (
        <MatchWizard
          open={wizardOpen}
          onOpenChange={open => {
            setWizardOpen(open)
            if (!open) setSelectedMatch(null)
          }}
          team={team}
          activeSeason={activeSeason}
          activePlayers={activePlayers}
          getPinHash={getStoredPinHash}
          matchId={selectedMatch.id}
          matchTitle={selectedMatch.title}
          onSaved={refresh}
        />
      )}

      {selectedMatch && (
        <EditPlannedMatchDialog
          open={editOpen}
          onOpenChange={open => {
            setEditOpen(open)
            if (!open) setSelectedMatch(null)
          }}
          match={selectedMatch}
          team={team}
          getPinHash={getStoredPinHash}
          onSaved={refresh}
        />
      )}

      {completingMatch && (
        <NoShowDialog
          open={noShowOpen}
          onOpenChange={open => {
            setNoShowOpen(open)
            if (!open) setCompletingMatch(null)
          }}
          match={completingMatch}
          slug={team.slug}
          getPinHash={getStoredPinHash}
          onSaved={() => {
            setCompletingMatch(null)
          }}
        />
      )}
    </div>
  )
}
