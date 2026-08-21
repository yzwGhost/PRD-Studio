import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { preloadEntryPath } from './paths'

describe('preloadEntryPath', () => {
  it('targets the sandbox-compatible CommonJS preload output', () => {
    expect(preloadEntryPath('D:/app/out/main')).toBe(join('D:/app/out/main', '../preload/index.js'))
  })
})
