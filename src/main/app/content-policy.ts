import { resolve, sep } from 'node:path'

export const productionCsp =
  "default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

export function rendererAssetPath(
  requestUrl: string,
  rendererRoot: string,
): string | null {
  try {
    const url = new URL(requestUrl)
    if (
      url.protocol !== 'loop:' ||
      url.host !== 'app' ||
      url.username ||
      url.password
    )
      return null
    const pathname = decodeURIComponent(url.pathname)
    if (pathname.includes('\0') || pathname.includes('\\')) return null
    const root = resolve(rendererRoot)
    const path = resolve(
      root,
      `.${pathname === '/' ? '/index.html' : pathname}`,
    )
    return path.startsWith(`${root}${sep}`) ? path : null
  } catch {
    return null
  }
}
