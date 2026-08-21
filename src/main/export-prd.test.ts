import { describe, expect, it, vi } from 'vitest'
import { createExporter } from './export-prd'

describe('createExporter', () => {
  it('writes Markdown to the path selected in the native dialog', async () => {
    const writeFile = vi.fn().mockResolvedValue(undefined)
    const exporter = createExporter({ showSaveDialog: vi.fn().mockResolvedValue({ canceled: false, filePath: 'D:/PRD/设备台账.md' }), writeFile })

    await expect(exporter.export('设备台账.md', '# 内容')).resolves.toEqual({ status: 'saved', path: 'D:/PRD/设备台账.md' })
    expect(writeFile).toHaveBeenCalledWith('D:/PRD/设备台账.md', '# 内容', 'utf8')
  })

  it('returns cancelled without writing when the dialog is dismissed', async () => {
    const writeFile = vi.fn()
    const exporter = createExporter({ showSaveDialog: vi.fn().mockResolvedValue({ canceled: true }), writeFile })

    await expect(exporter.export('设备台账.md', '# 内容')).resolves.toEqual({ status: 'cancelled' })
    expect(writeFile).not.toHaveBeenCalled()
  })
})
