import { join } from 'node:path'

export const preloadEntryPath = (mainDirectory: string) => join(mainDirectory, '../preload/index.js')
