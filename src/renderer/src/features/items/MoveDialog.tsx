import { useState, type FormEvent } from 'react'
import {
  tomorrowMorning,
  type Column,
  type Item,
} from '../../../../shared/items'
import { Modal } from '../../components/Modal'
import { useWorkspace } from '../../state/workspace'
import { localInput } from './ItemEditor'

export function MoveDialog({
  item,
  column,
  onClose,
}: {
  item: Item
  column: Column
  onClose: () => void
}) {
  const move = useWorkspace((state) => state.move)
  const [followUp, setFollowUp] = useState(
    localInput(
      item.followUpAt && new Date(item.followUpAt) > new Date()
        ? item.followUpAt
        : tomorrowMorning(new Date()).toISOString(),
    ),
  )
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    try {
      const saved = await move(
        item,
        column,
        followUp ? new Date(followUp).toISOString() : undefined,
      )
      if (saved) onClose()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to move card.')
    }
  }
  return (
    <Modal title={`Move to ${column}`} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <p>“{item.title}”</p>
        <p className="muted">
          {column === 'Done'
            ? 'This marks the deliverable complete.'
            : column === 'Needs my action'
              ? 'You will own the next action. The promised deadline stays the same.'
              : 'Someone else will own the next action. The promised deadline stays the same.'}
        </p>
        {column === 'Waiting on them' && (
          <label>
            Follow-up time
            <input
              type="datetime-local"
              required
              value={followUp}
              onChange={(event) => setFollowUp(event.target.value)}
            />
          </label>
        )}
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        <footer className="dialog-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" type="submit">
            Confirm move
          </button>
        </footer>
      </form>
    </Modal>
  )
}
