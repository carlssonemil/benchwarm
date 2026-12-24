'use client'

import { Button } from '@/components/ui/button'
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react'
import { ChanceList } from './chance-list'
import type { PlayerWithBank } from '@/types/database'

interface BankReviewStepProps {
  bankedPlayers: PlayerWithBank[]
  matchSize: number
  onBack: () => void
  onNext: () => void
  stepIndicator?: React.ReactNode
}

export function BankReviewStep({ bankedPlayers, matchSize, onBack, onNext, stepIndicator }: BankReviewStepProps) {
  const guaranteedCount = bankedPlayers.filter(p => p.is_guaranteed).length
  const spots = Math.max(0, matchSize - guaranteedCount)

  let summary = `${bankedPlayers.length - guaranteedCount} players on the wheel for ${spots} ${spots === 1 ? 'spot' : 'spots'}. Anyone who missed the last match gets a bigger slice.`
  let needsSpin = true
  if (bankedPlayers.length <= matchSize) {
    summary = 'There are enough spots for everyone, so no spin is needed.'
    needsSpin = false
  } else if (spots === 0) {
    summary = 'Guaranteed players fill every spot, so no spin is needed.'
    needsSpin = false
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">{summary}</p>

      <ChanceList players={bankedPlayers} matchSize={matchSize} />

      <div className="relative flex items-center justify-between pt-2">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeftIcon />
          Back
        </Button>

        <div className="absolute left-1/2 -translate-x-1/2">{stepIndicator}</div>

        <Button onClick={onNext}>
          {needsSpin ? 'Next' : 'See lineup'}
          <ArrowRightIcon />
        </Button>
      </div>
    </div>
  )
}
