export type BrandKey =
  | 'outlook'
  | 'slack'
  | 'teams'
  | 'apple-mail'
  | 'google-calendar'
  | 'linear'

export function BrandIcon({ brand, size = 22 }: { brand: BrandKey; size?: number }) {
  switch (brand) {
    case 'outlook':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="7" y="4" width="14" height="16" rx="2" fill="#0A2767" />
          <path d="M7 7l7 5 7-5v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7z" fill="#28A8EA" />
          <path d="M7 7l7 5 7-5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2z" fill="#0078D4" />
          <rect x="2" y="6" width="11" height="12" rx="2" fill="#0364B8" />
          <circle cx="7.5" cy="12" r="3" fill="none" stroke="#fff" strokeWidth="1.7" />
        </svg>
      )
    case 'slack':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5z" fill="#E01E5A" />
          <path d="M9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5z" fill="#36C5F0" />
          <path d="M18 9a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5z" fill="#2EB67D" />
          <path d="M15 18a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z" fill="#ECB22E" />
        </svg>
      )
    case 'teams':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="18" cy="7" r="2.2" fill="#5059C9" />
          <path d="M15 10.5h5a1.5 1.5 0 0 1 1.5 1.5v4a3 3 0 0 1-3 3H15v-8.5z" fill="#5059C9" />
          <circle cx="12.5" cy="6" r="2.7" fill="#7B83EB" />
          <path d="M8.5 10h8a1.5 1.5 0 0 1 1.5 1.5V17a4 4 0 0 1-4 4h-1.5a4 4 0 0 1-4-4v-7z" fill="#7B83EB" />
          <rect x="2.5" y="6.5" width="10" height="10" rx="2" fill="#4B53BC" />
          <path d="M5.5 9.5h4M7.5 9.5v4.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'apple-mail':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <defs>
            <linearGradient id="appleMailBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E90FF" />
              <stop offset="100%" stopColor="#4BC5FF" />
            </linearGradient>
          </defs>
          <rect x="2" y="3" width="20" height="18" rx="4.5" fill="url(#appleMailBg)" />
          <rect x="5" y="7" width="14" height="10" rx="1.5" fill="#fff" />
          <path d="M5.5 7.5L12 12.5l6.5-5" fill="none" stroke="#1E90FF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'google-calendar':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" fill="#fff" stroke="#4285F4" strokeWidth="1.5" />
          <path d="M3 7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v1H3V7z" fill="#4285F4" />
          <path d="M17 21h2a2 2 0 0 0 2-2v-2h-4v4z" fill="#EA4335" />
          <path d="M7 21h10v-3H7v3z" fill="#34A853" />
          <path d="M21 8v9h-3V8h3z" fill="#FBBC04" />
          <text x="12" y="16" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#1A73E8" fontFamily="-apple-system, sans-serif">31</text>
        </svg>
      )
    case 'linear':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#5E6AD2" />
          <path d="M4.2 14.3l5.5 5.5M3.5 11.1l9.4 9.4M5.1 8.3l10.6 10.6" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
  }
}
