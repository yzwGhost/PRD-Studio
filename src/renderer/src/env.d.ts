import type { ExportResult } from '../../../main/export-prd'
import type { PrdDocument } from '../../../shared/prd'

declare global {
  interface Window {
    prdStudio: {
      loadDraft(): Promise<PrdDocument | null>
      saveDraft(document: PrdDocument): Promise<void>
      exportMarkdown(defaultName: string, content: string): Promise<ExportResult>
    }
  }
}

export {}
