import { CheckCircle2 } from 'lucide-react'

export function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="empty">
      <CheckCircle2 size={28} strokeWidth={1.5} />
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  )
}
