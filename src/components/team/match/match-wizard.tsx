'use client'

import React, { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { AvailabilityStep } from './availability-step'
import { BankReviewStep } from './bank-review-step'
import { WheelStep } from './wheel-step'
import { ResultsStep } from './results-step'
import { computePlayerBanks } from '@/actions/match-actions'
import { runSelection, type SelectionResult } from '@/lib/selection'
import type { SpinRecord } from '@/components/team/wheel/use-gif-recorder'
import type { Player, PlayerWithBank, Season, Team } from '@/types/database'

type Step = 1 | 2 | 3 | 4

const STEP_LABELS: Record<Step, string> = {
  1: 'Who can play?',
  2: 'Chance to play',
  3: 'Spin the wheel',
  4: 'Lineup',
}

interface MatchWizardProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  team: Team
  activeSeason: Season
  activePlayers: Player[]
  getPinHash: () => string | null
  matchId: string
  matchTitle: string | null
  onSaved?: () => void
}

export function MatchWizard({
  open,
  onOpenChange,
  team,
  activeSeason,
  activePlayers,
  getPinHash,
  matchId,
  matchTitle,
  onSaved,
}: MatchWizardProps) {
  const router = useRouter()

  // Step state
  const [step, setStep] = useState<Step>(1)

  // Step 1 output
  const [availableIds, setAvailableIds] = useState<string[]>([])

  // Step 2 output (loaded from server)
  const [bankedPlayers, setBankedPlayers] = useState<PlayerWithBank[]>([])
  const [unavailablePlayers, setUnavailablePlayers] = useState<PlayerWithBank[]>([])
  const [isLoadingBanks, startBankTransition] = useTransition()

  // Step 3 output
  const [selection, setSelection] = useState<SelectionResult | null>(null)
  const [spins, setSpins] = useState<SpinRecord[]>([])

  // True from the first spin until the lineup is saved or thrown away
  const [hasUnsavedDraw, setHasUnsavedDraw] = useState(false)
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false)

  // Pre-check all active players when wizard opens
  useEffect(() => {
    if (open) {
      setAvailableIds(activePlayers.map(p => p.id))
      setStep(1)
      setSelection(null)
      setSpins([])
      setBankedPlayers([])
      setUnavailablePlayers([])
      setHasUnsavedDraw(false)
    }
  }, [open, activePlayers, activeSeason.id])

  function handleStep1Next() {
    startBankTransition(async () => {
      const banks = await computePlayerBanks(activeSeason.id, activePlayers)
      setBankedPlayers(banks.filter(p => availableIds.includes(p.id)))
      setUnavailablePlayers(banks.filter(p => !availableIds.includes(p.id)))
      setStep(2)
    })
  }

  function handleStep2Next() {
    const result = runSelection(bankedPlayers, team.match_size)
    if (result.spinNeeded) {
      setStep(3)
    } else {
      setSelection(result)
      setSpins([])
      setStep(4)
    }
  }

  function handleDrawComplete(result: SelectionResult, spinRecords: SpinRecord[]) {
    setSelection(result)
    setSpins(spinRecords)
    setStep(4)
  }

  function handleStep4Back() {
    setHasUnsavedDraw(false)
    setStep(selection?.spinNeeded ? 3 : 2)
  }

  function handleSaved() {
    onOpenChange(false)
    router.refresh()
    onSaved?.()
  }

  function handleClose() {
    if (hasUnsavedDraw) setConfirmLeaveOpen(true)
    else onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      {/* Wider on step 3 to give the wheel breathing room */}
      <DialogContent className={`max-h-[92dvh] flex flex-col overflow-hidden transition-all duration-300 ${step === 3 ? 'sm:max-w-xl' : 'sm:max-w-lg'}`}>
        <DialogHeader>
          <DialogTitle>{STEP_LABELS[step]}</DialogTitle>
          <DialogDescription>{matchTitle ?? activeSeason.name}</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-h-0 -mx-6 px-6 pb-2">
          <AnimatePresence mode="wait" initial={false}>
            {step === 1 && (
              <StepPane key="step-1">
                <AvailabilityStep
                  activePlayers={activePlayers}
                  availableIds={availableIds}
                  onChange={setAvailableIds}
                  onNext={handleStep1Next}
                  isLoading={isLoadingBanks}
                  stepIndicator={<StepIndicator current={step} />}
                />
              </StepPane>
            )}

            {step === 2 && (
              <StepPane key="step-2">
                <BankReviewStep
                  bankedPlayers={bankedPlayers}
                  matchSize={team.match_size}
                  onBack={() => setStep(1)}
                  onNext={handleStep2Next}
                  stepIndicator={<StepIndicator current={step} />}
                />
              </StepPane>
            )}

            {step === 3 && (
              <StepPane key="step-3">
                <WheelStep
                  bankedPlayers={bankedPlayers}
                  matchSize={team.match_size}
                  onBack={() => setStep(2)}
                  onDrawStart={() => setHasUnsavedDraw(true)}
                  onComplete={handleDrawComplete}
                  stepIndicator={<StepIndicator current={step} />}
                />
              </StepPane>
            )}

            {step === 4 && selection && (
              <StepPane key="step-4">
                <ResultsStep
                  slug={team.slug}
                  getPinHash={getPinHash}
                  matchId={matchId}
                  bankedPlayers={bankedPlayers}
                  unavailablePlayers={unavailablePlayers}
                  selection={selection}
                  spins={spins}
                  onBack={handleStep4Back}
                  onSaved={handleSaved}
                  stepIndicator={<StepIndicator current={step} />}
                />
              </StepPane>
            )}
          </AnimatePresence>
        </div>

        <ConfirmDialog
          open={confirmLeaveOpen}
          onOpenChange={setConfirmLeaveOpen}
          title="Leave without saving?"
          description="The players you've drawn will be lost."
          confirmLabel="Leave"
          cancelLabel="Keep going"
          onConfirm={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function StepPane({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18, ease: 'easeInOut' }}
    >
      {children}
    </motion.div>
  )
}

function StepIndicator({ current }: { current: Step }) {
  const steps: Step[] = [1, 2, 3, 4]
  return (
    <div className="flex items-center gap-1.5 shrink-0" aria-label={`Step ${current} of 4: ${STEP_LABELS[current]}`}>
      {steps.map(s => (
        <div
          key={s}
          className={`rounded-full h-1.5 transition-all duration-300 ease-in-out ${
            s === current
              ? 'w-4 bg-primary'
              : s < current
                ? 'w-1.5 bg-primary/40'
                : 'w-1.5 bg-muted-foreground/25'
          }`}
        />
      ))}
    </div>
  )
}
