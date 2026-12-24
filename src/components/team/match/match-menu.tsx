'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontalIcon, UsersIcon, CheckCircleIcon, Trash2Icon, PencilIcon } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface MatchMenuProps {
  hasLineup: boolean
  isCompleting: boolean
  onPickLineup: () => void
  onEdit: () => void
  onComplete: () => void
  onDelete: () => Promise<void>
}

/** The "…" menu with admin actions on a planned match. */
export function MatchMenu({
  hasLineup,
  isCompleting,
  onPickLineup,
  onEdit,
  onComplete,
  onDelete,
}: MatchMenuProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await onDelete()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" aria-label="Match options" className="relative size-8 sm:size-7 p-0 after:absolute after:inset-[-6px] after:content-['']">
            <MoreHorizontalIcon className="size-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onPickLineup}>
            <UsersIcon className="size-3.5" />
            {hasLineup ? 'Pick a new lineup' : 'Pick lineup'}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={onEdit}>
            <PencilIcon className="size-3.5" />
            Edit date / title
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={onComplete} disabled={isCompleting}>
            <CheckCircleIcon className="size-3.5" />
            {isCompleting ? 'Completing…' : 'Mark as played'}
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => setConfirmDeleteOpen(true)}
            disabled={isDeleting}
            className="text-destructive focus:text-destructive"
          >
            <Trash2Icon className="size-3.5" />
            {isDeleting ? 'Deleting…' : 'Delete'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete match?"
        description="This will permanently delete the match and all player records for it."
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </>
  )
}
