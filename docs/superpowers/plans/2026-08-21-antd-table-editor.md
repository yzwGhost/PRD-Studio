# Ant Design 表格编辑器 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 PRD Studio 翻新为 Ant Design 界面，并让子页面模块与展示区块能编辑、预览和导出动态 Markdown 表格。

**Architecture:** 在共享 PRD 数据模型中引入 `ContentTable`，并让模块和展示区块持有表格数组。共享层负责草稿兼容与 Markdown 转义/生成；渲染层使用独立 `ContentTableEditor` 负责表格编辑，`PrdForm` 只负责把数据回写到文档，应用布局改用 Ant Design 组件。

**Tech Stack:** Electron 38、React 19、TypeScript、Vite、Ant Design 6、Vitest、Testing Library。

**Spec:** `docs/superpowers/specs/2026-08-21-antd-table-editor-design.md`

## Global Constraints

- 保留 Electron IPC 导出 Markdown 与本地草稿自动保存行为。
- 每个 `ContentTable` 至少保留 1 行和 1 列。
- 旧草稿缺少 `tables` 时必须恢复为空数组。
- 单元格中的 `\\`、`|` 和换行必须被安全导出。
- 所有 placeholder 使用模板含义对应的具体提示，不使用通用“请填写”。
- 打包命令必须继续为 `npm run package:win`，并生成 64 位 NSIS 安装程序。

---

### Task 1: 共享表格模型、兼容和 Markdown 生成

**Files:**
- Modify: `src/shared/prd.ts`
- Modify: `src/shared/prd.test.ts`

**Interfaces:**
- Produces: `ContentTable`、`createContentTable(): ContentTable`、`normalizePrdDocument(value): PrdDocument` 和 `generateMarkdown(document): string` 的表格支持。
- Consumes: 现有 `ModuleItem`、`DisplayBlock` 和 `PrdDocument` 类型。

- [ ] **Step 1: 写入 Markdown 表格与旧草稿兼容的失败测试**

```ts
it('exports module and display tables as escaped Markdown tables', () => {
  const document = createEmptyPrd()
  document.modules = [{
    id: 'module-1', name: '编辑设备', type: '', purpose: '', openContext: '', content: '填写设备信息',
    loading: '', submit: '', completed: '', states: '',
    tables: [{ id: 'table-1', title: '字段定义', columns: ['字段|名称', '规则'], rows: [['device\\name', '必填\n展示']] }]
  }]
  document.displayBlocks = [{
    id: 'block-1', name: '设备列表', type: '', fields: '展示设备字段', defaultContent: '', source: '', visibleWhen: '',
    tables: [{ id: 'table-2', title: '', columns: ['列'], rows: [['值']] }]
  }]

  expect(generateMarkdown(document)).toContain('#### 字段定义')
  expect(generateMarkdown(document)).toContain('| 字段\\|名称 | 规则 |')
  expect(generateMarkdown(document)).toContain('| device\\\\name | 必填<br/>展示 |')
  expect(generateMarkdown(document)).toContain('| 列 |\n| --- |\n| 值 |')
})

it('normalizes legacy items with empty table arrays and rectangular rows', () => {
  const result = normalizePrdDocument({
    ...createEmptyPrd(),
    modules: [{ id: 'module-1', name: '', type: '', purpose: '', openContext: '', content: '', loading: '', submit: '', completed: '', states: '' }],
    displayBlocks: [{ id: 'block-1', name: '', type: '', fields: '', defaultContent: '', source: '', visibleWhen: '', tables: [{ id: 'table-1', title: '', columns: ['A', 'B'], rows: [['x']] }] }]
  })

  expect(result.modules[0].tables).toEqual([])
  expect(result.displayBlocks[0].tables[0].rows).toEqual([['x', '']])
})
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `npm test -- src/shared/prd.test.ts`

Expected: FAIL，因为 `tables` 与 Markdown 表格输出尚未实现。

- [ ] **Step 3: 实现最小共享表格逻辑**

```ts
export type ContentTable = { id: string; title: string; columns: string[]; rows: string[][] }

export const createContentTable = (): ContentTable => ({
  id: createId(), title: '', columns: ['列 1', '列 2'], rows: [['', ''], ['', '']]
})

const escapeCell = (value: string) => value.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br/>')
const markdownTable = (table: ContentTable) => {
  if (!table.columns.length || !table.rows.length) return ''
  const row = (cells: string[]) => `| ${cells.map(escapeCell).join(' | ')} |`
  return [table.title ? `#### ${table.title}` : '', row(table.columns), `| ${table.columns.map(() => '---').join(' | ')} |`, ...table.rows.map(row)].filter(Boolean).join('\n')
}
```

新增 `tables` 到 `ModuleItem` 和 `DisplayBlock`，在 `normalizePrdDocument` 中补齐并规整行数据；在两个对应 Markdown 条目中，文本字段后追加非空表格。

- [ ] **Step 4: 运行共享层测试并确认通过**

Run: `npm test -- src/shared/prd.test.ts`

Expected: PASS，包含既有测试和新增的表格导出/兼容测试。

- [ ] **Step 5: 提交变更**

项目尚未初始化 Git；跳过提交，并在任务交接中记录该限制。

### Task 2: 表格编辑器组件

**Files:**
- Create: `src/renderer/src/components/ContentTableEditor.tsx`
- Create: `src/renderer/src/components/ContentTableEditor.test.tsx`

**Interfaces:**
- Consumes: `ContentTable` 与 `createContentTable`。
- Produces: `ContentTableEditor({ tables, onChange, label }): JSX.Element`，其中 `onChange(next: ContentTable[]): void` 返回完整表格数组。

- [ ] **Step 1: 写入表格编辑器的失败测试**

```tsx
it('adds a table, columns and rows then publishes the updated structure', async () => {
  const onChange = vi.fn()
  const user = userEvent.setup()
  render(<ContentTableEditor label="展示字段或列" tables={[]} onChange={onChange} />)

  await user.click(screen.getByRole('button', { name: '添加表格' }))
  expect(onChange).toHaveBeenCalledWith([expect.objectContaining({ columns: ['列 1', '列 2'], rows: [['', ''], ['', '']] })])
})

it('disables row and column removal when one remains', () => {
  render(<ContentTableEditor label="展示字段或列" tables={[{ id: 'table-1', title: '', columns: ['列 1'], rows: [['']] }]} onChange={vi.fn()} />)

  expect(screen.getByRole('button', { name: '删除列 列 1' })).toBeDisabled()
  expect(screen.getByRole('button', { name: '删除第 1 行' })).toBeDisabled()
})
```

- [ ] **Step 2: 运行组件测试并确认失败**

Run: `npm test -- src/renderer/src/components/ContentTableEditor.test.tsx`

Expected: FAIL，因为组件尚不存在。

- [ ] **Step 3: 实现最小可编辑表格组件**

```tsx
export function ContentTableEditor({ tables, onChange, label }: Props) {
  const updateTable = (index: number, next: ContentTable) => onChange(tables.map((table, itemIndex) => itemIndex === index ? next : table))
  return <Form.Item label={`${label}表格`}>
    <Button onClick={() => onChange([...tables, createContentTable()])}>添加表格</Button>
    {tables.map((table, index) => <Card key={table.id}>...</Card>)}
  </Form.Item>
}
```

使用 `Card`、`Input`、`Table`、`Button`、`Popconfirm` 和图标；为每列、每行提供 `aria-label`，表格删除通过 `Popconfirm` 确认。将修改后的矩形行数组一次性传给 `onChange`。

- [ ] **Step 4: 运行组件测试并确认通过**

Run: `npm test -- src/renderer/src/components/ContentTableEditor.test.tsx`

Expected: PASS，且删除保护断言通过。

- [ ] **Step 5: 提交变更**

项目尚未初始化 Git；跳过提交，并在任务交接中记录该限制。

### Task 3: 表单接入、模板化 placeholder 与 Ant Design 布局

**Files:**
- Modify: `src/renderer/src/components/PrdForm.tsx`
- Modify: `src/renderer/src/components/SectionSidebar.tsx`
- Modify: `src/renderer/src/components/MarkdownPreview.tsx`
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/index.css`
- Modify: `src/renderer/src/App.test.tsx`

**Interfaces:**
- Consumes: `ContentTableEditor`，并向它传入 `ModuleItem.tables` 或 `DisplayBlock.tables`。
- Produces: 使用 Ant Design `Layout`、`Menu`、`Card`、`Button` 的三栏编辑界面；所有字段使用对应模板语义的 placeholder。

- [ ] **Step 1: 写入界面接入的失败测试**

```tsx
it('adds a table to a display block and updates the live Markdown preview', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('button', { name: '展示内容' }))
  await user.click(screen.getByRole('button', { name: '新增展示区块' }))
  await user.click(screen.getByRole('button', { name: '添加表格' }))

  expect(screen.getByText('| 列 1 | 列 2 |')).toBeInTheDocument()
})

it('uses template-specific placeholder copy', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('button', { name: '页面概览' }))
  expect(screen.getByPlaceholderText('例如：列表页、详情页、配置页、表单页、弹窗或抽屉')).toBeInTheDocument()
})
```

- [ ] **Step 2: 运行渲染测试并确认失败**

Run: `npm test -- src/renderer/src/App.test.tsx`

Expected: FAIL，因为表格编辑器尚未接入，且 placeholder 文案尚未更新。

- [ ] **Step 3: 最小实现表单与界面改造**

在 `PrdForm` 中用显式 `placeholderByLabel` 覆盖全部字段，并在模块 `content` 与展示区块 `fields` 后渲染：

```tsx
<ContentTableEditor
  label="展示或表单内容"
  tables={entry.tables}
  onChange={(tables) => update({ ...entry, tables })}
/>
```

将重复条目外壳改为 `Card`，操作替换为 `Button`；用 `Layout.Header`、`Layout.Sider`、`Menu`、`Typography` 和 `Space` 改写应用外壳，保留新建、复制、导出与保存提示行为。为窄窗口补充横向滚动和最小宽度样式。

- [ ] **Step 4: 运行渲染测试并确认通过**

Run: `npm test -- src/renderer/src/App.test.tsx`

Expected: PASS，新增表格后的预览包含 Markdown 表格，页面类型 placeholder 与模板一致。

- [ ] **Step 5: 提交变更**

项目尚未初始化 Git；跳过提交，并在任务交接中记录该限制。

### Task 4: 全量回归、构建与安装包验证

**Files:**
- Verify only: `package.json`、`release/`

**Interfaces:**
- Consumes: 全部实现及既有 `package:win` 脚本。
- Produces: 通过测试、类型检查、生产构建和 NSIS 安装器的验证记录。

- [ ] **Step 1: 运行完整测试集**

Run: `npm test`

Expected: 所有测试文件通过，零失败。

- [ ] **Step 2: 运行类型检查**

Run: `npm run typecheck`

Expected: 退出码 0。

- [ ] **Step 3: 运行生产构建**

Run: `npm run build`

Expected: 主进程、预加载和渲染端构建均成功。

- [ ] **Step 4: 打包 Windows 安装程序并验证文件**

Run: `npm run package:win`

Expected: `release/PRD Studio-0.1.0-setup.exe` 存在且大小大于 0。

- [ ] **Step 5: 提交变更**

项目尚未初始化 Git；跳过提交，并在最终交接中提供变更文件、验证输出和安装程序路径。
