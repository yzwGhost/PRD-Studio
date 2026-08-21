import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { PrdDocument } from '../shared/prd'

const draftFileName = 'latest-prd.json'

export const createDraftStore = (directory: string) => ({
  async load(): Promise<PrdDocument | null> {
    try {
      return JSON.parse(await readFile(join(directory, draftFileName), 'utf8')) as PrdDocument
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  },
  async save(document: PrdDocument): Promise<void> {
    await mkdir(directory, { recursive: true })
    await writeFile(join(directory, draftFileName), JSON.stringify(document), 'utf8')
  }
})
