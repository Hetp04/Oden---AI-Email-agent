import { Undo2, X } from 'lucide-react'

export function Toast({
  message,
  onUndo,
  onDismiss,
}: {
  message: string
  onUndo?: () => void
  onDismiss: () => void
}) {
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{message}</span>
      {onUndo && (
        <button type="button" className="toast-undo" onClick={onUndo}>
          <Undo2 size={14} />
          Undo
        </button>
      )}
      <button
        type="button"
        className="toast-dismiss"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        <X size={14} />
      </button>
    </div>
  )
}
