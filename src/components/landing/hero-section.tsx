'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CreateTeamDialog } from './create-team-dialog'
import { JoinTeamForm } from './join-team-form'
import { DemoWheel } from './demo-wheel'
import { FairnessRule } from './fairness-rule'
import { RecentTeams } from './recent-teams'
import type { FirstLineup } from '@/types/database'

export function HeroSection() {
  const [createOpen, setCreateOpen] = useState(false)
  const [lineup, setLineup] = useState<FirstLineup | null>(null) // drawn on the demo wheel

  function openCreate(drawn: FirstLineup | null) {
    setLineup(drawn)
    setCreateOpen(true)
  }

  return (
    <div className="flex flex-col gap-14 w-full max-w-5xl mx-auto px-4 pt-24 pb-20 md:pt-28">
      <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-10 md:pb-6">
        <div className="flex flex-col gap-6 w-full max-w-lg md:pt-12">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tighter text-balance">
            Too many players? Spin for it.
          </h1>

          <p className="text-lg text-muted-foreground leading-relaxed text-pretty">
            Spin the wheel to pick who plays. Whoever sits out gets a bigger slice next
            time, and missing two in a row guarantees a spot.
          </p>

          <div className="flex flex-col gap-3 w-full md:max-w-sm">
            <Button variant="secondary" size="lg" className="w-full" onClick={() => openCreate(null)}>
              Create a team
            </Button>

            <JoinTeamForm />
          </div>

          <p className="text-sm text-muted-foreground">
            No accounts. Share a link, and a PIN keeps the settings yours.
          </p>
        </div>

        <DemoWheel onSave={openCreate} />
      </div>

      <RecentTeams />

      <FairnessRule />

      <CreateTeamDialog open={createOpen} onOpenChange={setCreateOpen} lineup={lineup} />
    </div>
  )
}
