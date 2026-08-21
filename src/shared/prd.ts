export type Overview = {
  name: string
  folderName: string
  location: string
  pageType: string
  goal: string
  entryContext: string
  references: string
}

export type Visual = { reference: string; layout: string; stylePreference: string }

export type ContentTable = {
  id: string
  title: string
  columns: string[]
  rows: string[][]
}

export type ModuleItem = {
  id: string; name: string; type: string; purpose: string; openContext: string; content: string
  loading: string; submit: string; completed: string; states: string; tables: ContentTable[]
}

export type DisplayBlock = {
  id: string; name: string; type: string; fields: string; defaultContent: string; source: string; visibleWhen: string; tables: ContentTable[]
}

export type Interaction = {
  id: string; name: string; trigger: string; precondition: string; flow: string; validation: string
  success: string; failure: string; apiNames: string[]
}

export type PageStates = { loading: string; empty: string; error: string; refresh: string; boundaries: string }

export type ApiItem = {
  id: string; name: string; related: string[]; methodPath: string; timing: string; requestParameters: string
  response: string; pagination: string; notes: string; requestParameterTables: ContentTable[]
}

export type RepeatableItem = ModuleItem | DisplayBlock | Interaction | ApiItem

export type PrdDocument = {
  overview: Overview
  visual: Visual
  modules: ModuleItem[]
  displayBlocks: DisplayBlock[]
  interactions: Interaction[]
  states: PageStates
  apis: ApiItem[]
}

export const createEmptyPrd = (): PrdDocument => ({
  overview: { name: '', folderName: '', location: '', pageType: '', goal: '', entryContext: '', references: '' },
  visual: { reference: '', layout: '', stylePreference: '' },
  modules: [],
  displayBlocks: [],
  interactions: [],
  states: { loading: '', empty: '', error: '', refresh: '', boundaries: '' },
  apis: []
})

export const createId = (): string => crypto.randomUUID()

export const createContentTable = (): ContentTable => ({
  id: createId(),
  title: '',
  columns: ['列 1', '列 2'],
  rows: [['', ''], ['', '']]
})

export const cloneItem = <T extends RepeatableItem>(item: T): T => ({ ...item, id: createId() })

const toSelections = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : typeof value === 'string' ? value.split('、').map((item) => item.trim()).filter(Boolean) : []

const normalizeTables = (value: unknown): ContentTable[] => {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const candidate = entry as Partial<ContentTable>
    const columns = Array.isArray(candidate.columns) ? candidate.columns.filter((column): column is string => typeof column === 'string') : []
    const normalizedColumns = columns.length ? columns : ['列 1']
    const sourceRows = Array.isArray(candidate.rows) ? candidate.rows : []
    const rows = sourceRows.length
      ? sourceRows.map((row) => normalizedColumns.map((_, index) => Array.isArray(row) && typeof row[index] === 'string' ? row[index] : ''))
      : [normalizedColumns.map(() => '')]
    return [{ id: typeof candidate.id === 'string' ? candidate.id : createId(), title: typeof candidate.title === 'string' ? candidate.title : '', columns: normalizedColumns, rows }]
  })
}

export const normalizePrdDocument = (value: unknown): PrdDocument => {
  const document = value as PrdDocument
  return {
    ...document,
    modules: (document.modules ?? []).map((item) => ({ ...item, tables: normalizeTables(item.tables) })),
    displayBlocks: (document.displayBlocks ?? []).map((item) => ({ ...item, tables: normalizeTables(item.tables) })),
    interactions: (document.interactions ?? []).map((item) => ({ ...item, apiNames: toSelections(item.apiNames) })),
    apis: (document.apis ?? []).map((item) => {
      const requestParameterTables = normalizeTables(item.requestParameterTables)
      return { ...item, related: toSelections(item.related), requestParameterTables: requestParameterTables.length ? [requestParameterTables[0]] : [createContentTable()] }
    })
  }
}

const line = (label: string, value: string) => `- ${label}：${value}`

const item = (heading: string, lines: Array<[string, string]>) =>
  `### ${heading}\n\n${lines.map(([label, value]) => line(label, value)).join('\n')}`

const escapeCell = (value: string): string => value.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br/>')

const markdownTable = (table: ContentTable): string => {
  if (!table.columns.length || !table.rows.length) return ''
  const row = (cells: string[]) => `| ${cells.map(escapeCell).join(' | ')} |`
  return [table.title ? `#### ${table.title}` : '', row(table.columns), `| ${table.columns.map(() => '---').join(' | ')} |`, ...table.rows.map(row)].filter(Boolean).join('\n')
}

const itemWithTables = (heading: string, lines: Array<[string, string]>, tables: ContentTable[]): string =>
  [item(heading, lines), ...tables.map(markdownTable).filter(Boolean)].join('\n\n')

export const generateMarkdown = (document: PrdDocument): string => {
  const overview = document.overview
  const visual = document.visual
  const state = document.states
  const modules = document.modules.map((entry) => itemWithTables('子页面模块条目', [
    ['模块名称', entry.name], ['模块类型', entry.type], ['业务用途', entry.purpose], ['打开方式与上下文', entry.openContext],
    ['展示或表单内容', entry.content], ['数据加载（可选）', entry.loading], ['提交或操作', entry.submit],
    ['完成后的变化', entry.completed], ['特殊状态（可选）', entry.states]
  ], entry.tables)).join('\n\n')
  const displayBlocks = document.displayBlocks.map((entry) => itemWithTables('展示区块', [
    ['区块名称', entry.name], ['区块类型', entry.type], ['展示字段或列', entry.fields], ['默认内容与排序（可选）', entry.defaultContent],
    ['数据来源', entry.source], ['可见条件（可选）', entry.visibleWhen]
  ], entry.tables)).join('\n\n')
  const interactions = document.interactions.map((entry) => item('交互条目', [
    ['交互名称', entry.name], ['触发方式', entry.trigger], ['前置条件（可选）', entry.precondition], ['交互流程与结果', entry.flow],
    ['表单校验、二次确认或风险提示（可选）', entry.validation], ['成功后的页面变化', entry.success],
    ['失败后的提示或恢复方式（可选）', entry.failure], ['关联接口名称', entry.apiNames.join('、')]
  ])).join('\n\n')
  const apis = document.apis.map((entry) => {
    const requestParameterSection = [
      [line('接口名称', entry.name), line('关联展示区块／交互', entry.related.join('、')), line('请求方式与路径', entry.methodPath), line('调用时机', entry.timing), line('请求参数', entry.requestParameters)].join('\n'),
      ...(entry.requestParameterTables ?? []).map(markdownTable).filter(Boolean),
      [line('返回数据格式', entry.response ? `\n\`\`\`json\n${entry.response}\n\`\`\`` : ''), line('分页与排序（可选）', entry.pagination), line('补充说明（可选）', entry.notes)].join('\n')
    ].join('\n\n')

    return `### 接口条目\n\n${requestParameterSection}`
  }).join('\n\n')

  return [
    '# 页面生成需求',
    '## 1. 页面概览',
    [line('页面名称', overview.name), line('页面文件夹名称（可选）', overview.folderName), line('页面位置', overview.location), line('页面类型', overview.pageType), line('页面目标', overview.goal), line('进入方式与上下文', overview.entryContext), line('关联需求、原型或参考页面（可选）', overview.references)].join('\n'),
    '## 2. 视觉与布局',
    [line('设计稿／截图／参考链接（可选）', visual.reference), line('页面布局与区块说明', visual.layout), line('样式与交互偏好（可选）', visual.stylePreference)].join('\n'),
    '## 3. 子页面模块（按需复制)', modules || '暂无',
    '## 4. 展示内容', displayBlocks || '暂无',
    '## 5. 交互内容', interactions || '暂无',
    '## 6. 页面状态与边界',
    [line('首次加载', state.loading), line('空数据', state.empty), line('接口异常', state.error), line('数据刷新与跨页面同步（可选）', state.refresh), line('特殊边界（可选）', state.boundaries)].join('\n'),
    '## 7. 接口信息', apis || '暂无'
  ].join('\n\n')
}
