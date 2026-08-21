import { describe, expect, it, vi } from 'vitest'
import { removeApplicationMenu } from './window-menu'

describe('removeApplicationMenu', () => {
  it('removes Electron’s native menu bar', () => {
    const setApplicationMenu = vi.fn()

    removeApplicationMenu({ setApplicationMenu })

    expect(setApplicationMenu).toHaveBeenCalledWith(null)
  })
})
