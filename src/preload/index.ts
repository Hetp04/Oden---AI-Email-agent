import { contextBridge } from 'electron'
import type { DesktopApi } from '../shared/contracts'

const api: DesktopApi = { platform: 'desktop' }
contextBridge.exposeInMainWorld('loop', api)
