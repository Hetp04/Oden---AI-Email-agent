import type { DesktopApi } from '../../shared/contracts'

declare global {
  interface Window {
    readonly loop: DesktopApi
  }
}
