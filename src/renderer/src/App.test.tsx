import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

beforeEach(() => {
  window.prdStudio = {
    loadDraft: vi.fn().mockResolvedValue(null),
    saveDraft: vi.fn().mockResolvedValue(undefined),
    exportMarkdown: vi.fn().mockResolvedValue({ status: 'cancelled' })
  }
})

afterEach(cleanup)

describe('App', () => {
  it('updates the Markdown preview when the page name changes', async () => {
    render(<App />)
    await userEvent.type(await screen.findByLabelText('页面名称'), '巡检任务')
    expect(screen.getByTestId('markdown-preview')).toHaveTextContent('- 页面名称：巡检任务')
  })

  it('adds a repeatable interaction form', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('menuitem', { name: '5. 交互内容' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增交互条目' }))
    expect(screen.getAllByLabelText('交互名称')).toHaveLength(1)
  })

  it('duplicates a repeatable interaction form', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('menuitem', { name: '5. 交互内容' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增交互条目' }))
    await userEvent.click(await screen.findByRole('button', { name: /^复\s*制$/ }))
    expect(screen.getAllByLabelText('交互名称')).toHaveLength(2)
  })

  it('keeps page actions available above the workspace', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: '导出 Markdown' })).toBeInTheDocument()
    expect(screen.getByLabelText('页面名称')).toHaveAttribute('placeholder')
  })

  it('renders editable fields through Ant Design Form items', () => {
    const { container } = render(<App />)
    expect(container.querySelector('.ant-form-item')).toBeInTheDocument()
  })

  it('adds a table to a display block and updates the live Markdown preview', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('menuitem', { name: '4. 展示内容' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增展示区块' }))
    await userEvent.click(await screen.findByRole('button', { name: '添加表格' }))

    expect(screen.getByTestId('markdown-preview')).toHaveTextContent('| 列 1 | 列 2 |')
  })

  it('uses template-specific placeholder copy', () => {
    render(<App />)

    expect(screen.getByPlaceholderText('例如：列表页、详情页、配置页、表单页、弹窗或抽屉')).toBeInTheDocument()
  })

  it('accepts input after switching to the module section', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('menuitem', { name: '3. 子页面模块' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增子页面模块' }))
    await userEvent.type(screen.getByLabelText('模块名称'), '编辑设备')

    expect(screen.getByLabelText('模块名称')).toHaveValue('编辑设备')
    expect(screen.getByTestId('markdown-preview')).toHaveTextContent('- 模块名称：编辑设备')
  })

  it('uses single-line inputs for names and types in repeatable sections', async () => {
    render(<App />)

    await userEvent.click(await screen.findByRole('menuitem', { name: '3. 子页面模块' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增子页面模块' }))
    expect(screen.getByLabelText('模块名称').tagName).toBe('INPUT')
    expect(screen.getByLabelText('模块类型').tagName).toBe('INPUT')
    expect(screen.getByLabelText('业务用途').tagName).toBe('TEXTAREA')

    await userEvent.click(await screen.findByRole('menuitem', { name: '4. 展示内容' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增展示区块' }))
    expect(screen.getByLabelText('区块名称').tagName).toBe('INPUT')
    expect(screen.getByLabelText('区块类型').tagName).toBe('INPUT')

    await userEvent.click(await screen.findByRole('menuitem', { name: '5. 交互内容' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增交互条目' }))
    expect(screen.getByLabelText('交互名称').tagName).toBe('INPUT')
    expect(screen.getByLabelText('触发方式').tagName).toBe('INPUT')
  })

  it('keeps the responsive form at a usable minimum width', () => {
    render(<App />)

    expect(screen.getByTestId('prd-form')).toHaveStyle({ minWidth: '560px' })
  })

  it('adds a request parameter table to an API item', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('menuitem', { name: '7. 接口信息' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增接口条目' }))

    expect(screen.queryByLabelText('请求参数')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '添加表格' })).not.toBeInTheDocument()
    expect(screen.getAllByLabelText('列名 1').length).toBeGreaterThan(0)
    expect(screen.getByTestId('markdown-preview')).toHaveTextContent('| 列 1 | 列 2 |')
  })

  it('changes pane width when the splitter is dragged', () => {
    render(<App />)
    const splitter = screen.getByRole('separator', { name: '调整编辑区与预览区宽度' })
    fireEvent(splitter, new MouseEvent('pointerdown', { bubbles: true, clientX: 400 }))
    fireEvent(window, new MouseEvent('pointermove', { clientX: 620 }))
    fireEvent(window, new MouseEvent('pointerup'))

    expect(screen.getByTestId('editor-pane')).not.toHaveStyle({ flexBasis: '52%' })
  })

  it('renders the API response format as a code input', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('menuitem', { name: '7. 接口信息' }))
    await userEvent.click(await screen.findByRole('button', { name: '新增接口条目' }))

    expect(screen.getByLabelText('返回数据格式')).toHaveClass('code-input')
  })
})
