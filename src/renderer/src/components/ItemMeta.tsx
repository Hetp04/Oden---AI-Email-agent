import { FileText, UserRound } from 'lucide-react'
import gmailLogo from '../assets/gmail.png'

export function PersonAvatar({
  name,
  size = 'md',
}: {
  name: string
  size?: 'sm' | 'md'
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('') || 'Y'
  const tone =
    [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0) % 4
  return (
    <span
      className={`person-avatar tone-${tone} ${size === 'sm' ? 'person-avatar-sm' : ''}`}
      aria-hidden="true"
    >
      {name.trim() ? initials : <UserRound size={size === 'sm' ? 11 : 14} />}
    </span>
  )
}

export function ItemSource({ linked }: { linked: boolean }) {
  return (
    <span className="item-source">
      {linked ? (
        <img src={gmailLogo} width={14} height={14} alt="" />
      ) : (
        <FileText size={13} />
      )}
      {linked ? 'Gmail' : 'Manual'}
    </span>
  )
}

export function shortDate(value: string): string {
  return new Date(value).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  })
}
