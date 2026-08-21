import { contextBridge, ipcRenderer } from 'electron'
import type { PrdDocument } from '../shared/prd'
import type { ExportResult } from '../main/export-prd'

contextBridge.exposeInMainWorld('prdStudio', {
  loadDraft: () => ipcRenderer.invoke('prd:load-draft') as Promise<PrdDocument | null>,
  saveDraft: (document: PrdDocument) => ipcRenderer.invoke('prd:save-draft', document) as Promise<void>,
  exportMarkdown: (defaultName: string, content: string) => ipcRenderer.invoke('prd:export-markdown', defaultName, content) as Promise<ExportResult>
})
