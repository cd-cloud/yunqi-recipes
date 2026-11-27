import { TriangleAlert } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  danger?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function ConfirmDialog({ open, title, description, confirmLabel, danger = false, onOpenChange, onConfirm }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="confirm-dialog" showCloseButton={false}>
        <DialogHeader className="confirm-dialog__header">
          <div className={`confirm-dialog__icon ${danger ? 'is-danger' : ''}`}><TriangleAlert aria-hidden="true" /></div>
          <div className="confirm-dialog__copy">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </div>
        </DialogHeader>
        <DialogFooter className="confirm-dialog__actions">
          <button type="button" className="button button--quiet" onClick={() => onOpenChange(false)}>取消</button>
          <button type="button" className={`button ${danger ? 'button--danger' : 'button--primary'}`} onClick={onConfirm}>{confirmLabel}</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
