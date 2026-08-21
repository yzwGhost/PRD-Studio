export type ExportResult = { status: 'saved'; path: string } | { status: 'cancelled' } | { status: 'error'; message: string }

type SaveDialogResult = { canceled: boolean; filePath?: string }
type ExportDependencies = {
  showSaveDialog: (options: { defaultPath: string; filters: Array<{ name: string; extensions: string[] }> }) => Promise<SaveDialogResult>
  writeFile: (path: string, content: string, encoding: 'utf8') => Promise<void>
}

export const createExporter = ({ showSaveDialog, writeFile }: ExportDependencies) => ({
  async export(defaultName: string, content: string): Promise<ExportResult> {
    try {
      const result = await showSaveDialog({ defaultPath: defaultName, filters: [{ name: 'Markdown', extensions: ['md'] }] })
      if (result.canceled || !result.filePath) return { status: 'cancelled' }
      await writeFile(result.filePath, content, 'utf8')
      return { status: 'saved', path: result.filePath }
    } catch (error: unknown) {
      return { status: 'error', message: error instanceof Error ? error.message : '无法写入导出文件' }
    }
  }
})
