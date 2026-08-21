import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContentTableEditor } from './ContentTableEditor'

describe('ContentTableEditor', () => {
  it('adds a table with editable default rows and columns', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    render(<ContentTableEditor label="展示字段或列" tables={[]} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: '添加表格' }))

    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ columns: ['列 1', '列 2'], rows: [['', ''], ['', '']] })
    ])
  })

  it('disables row and column removal when one remains', () => {
    render(<ContentTableEditor label="展示字段或列" tables={[{ id: 'table-1', title: '', columns: ['列 1'], rows: [['']] }]} onChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: '删除列 列 1' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '删除第 1 行' })).toBeDisabled()
  })
})
