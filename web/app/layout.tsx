import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Applications | Loop Jobs',
  description: 'Keep your job search organized.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>
}
