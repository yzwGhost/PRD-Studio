import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createEmptyPrd } from '../shared/prd'
import { createDraftStore } from './draft-store'

const directories: string[] = []

afterEach(async () => { await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))) })

describe('createDraftStore', () => {
  it('restores the latest UTF-8 draft that was saved', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'prd-studio-'))
    directories.push(directory)
    const document = createEmptyPrd()
    document.overview.name = '测试页面'

    await createDraftStore(directory).save(document)

    await expect(createDraftStore(directory).load()).resolves.toEqual(document)
  })

  it('returns null before a draft has been saved', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'prd-studio-'))
    directories.push(directory)

    await expect(createDraftStore(directory).load()).resolves.toBeNull()
  })
})
