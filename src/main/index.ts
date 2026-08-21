import { app, BrowserWindow, dialog, ipcMain, Menu } from 'electron'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { PrdDocument } from '../shared/prd'
import { createDraftStore } from './draft-store'
import { createExporter } from './export-prd'
import { preloadEntryPath } from './paths'
import { removeApplicationMenu } from './window-menu'

const createWindow = () => {
  const window = new BrowserWindow({
    width: 1500,
    height: 920,
    minWidth: 1100,
    minHeight: 720,
    webPreferences: { preload: preloadEntryPath(__dirname), contextIsolation: true, nodeIntegration: false, sandbox: true }
  })
  if (process.env.ELECTRON_RENDERER_URL) window.loadURL(process.env.ELECTRON_RENDERER_URL)
  else window.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  removeApplicationMenu(Menu)
  const store = createDraftStore(app.getPath('userData'))
  const exporter = createExporter({ showSaveDialog: (options) => dialog.showSaveDialog(options), writeFile })
  ipcMain.handle('prd:load-draft', () => store.load())
  ipcMain.handle('prd:save-draft', (_event, document: PrdDocument) => store.save(document))
  ipcMain.handle('prd:export-markdown', (_event, defaultName: string, content: string) => exporter.export(defaultName, content))
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
