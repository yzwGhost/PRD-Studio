import { createContentTable, type ApiItem, type DisplayBlock, type Interaction, type ModuleItem, type PrdDocument } from '../../../shared/prd'
import { Button, Card, Form, Input, Select, Space } from 'antd'
import { ContentTableEditor } from './ContentTableEditor'
import type { Section } from './SectionSidebar'

const placeholderByLabel: Record<string, string> = {
  '页面名称': '例如：设备台账', '页面文件夹名称（可选）': '可留空，将按项目命名风格自动生成', '页面位置': '例如：资源管理／设备台账',
  '页面类型': '例如：列表页、详情页、配置页、表单页、弹窗或抽屉', '页面目标': '说明用户希望在本页面完成的业务目标',
  '进入方式与上下文': '说明从哪里进入，以及携带的参数或上下文', '关联需求、原型或参考页面（可选）': '填写需求编号、原型链接或参考页面；没有可留空',
  '设计稿／截图／参考链接（可选）': '填写设计稿、截图或参考链接；没有可留空', '页面布局与区块说明': '从上到下描述页面区块，例如：筛选区、工具栏、列表和详情区',
  '样式与交互偏好（可选）': '例如：全屏、响应式、表格密度、重点状态颜色和默认排序', '模块名称': '例如：新增设备弹窗',
  '模块类型': '例如：创建弹窗、编辑弹窗、抽屉或子标签页', '业务用途': '说明用户在该模块中完成的操作',
  '打开方式与上下文': '说明由哪个操作打开，以及携带哪些参数', '展示或表单内容': '说明字段、必填规则、默认值、编辑限制与联动规则；可在下方添加表格',
  '数据加载（可选）': '说明打开时是否加载、关联接口和使用的上下文参数；没有可留空', '提交或操作': '说明操作流程、关联接口以及是否需要二次确认',
  '完成后的变化': '例如：关闭模块并刷新主页面，或更新局部数据', '特殊状态（可选）': '说明加载、空态、失败提示和无数据处理；没有可留空',
  '区块名称': '例如：设备列表', '区块类型': '例如：描述信息、统计卡片、筛选表单、表格或时间线',
  '展示字段或列': '说明字段名称、数据字段及展示格式；可在下方添加字段表', '默认内容与排序（可选）': '说明默认内容、分页、筛选和排序规则；没有可留空',
  '数据来源': '填写接口名称、页面入口参数、固定文案或无', '可见条件（可选）': '说明在何种条件下展示该区块；默认始终展示可留空',
  '交互名称': '例如：查询设备', '触发方式': '例如：按钮、行点击、字段链接、页面初始化或切换标签',
  '前置条件（可选）': '说明可执行前必须满足的条件；没有可留空', '交互流程与结果': '按步骤说明用户操作、系统处理和最终结果',
  '表单校验、二次确认或风险提示（可选）': '说明校验规则、确认文案或风险提示；没有可留空', '成功后的页面变化': '例如：刷新列表、关闭弹窗、跳转或更新局部数据',
  '失败后的提示或恢复方式（可选）': '说明失败提示、重试方式或页面恢复逻辑；没有可留空', '首次加载': '例如：展示骨架屏，加载完成后显示页面内容',
  '空数据': '说明空数据文案、插图或引导操作', '接口异常': '说明默认错误提示，以及是否允许重试',
  '数据刷新与跨页面同步（可选）': '说明刷新时机和跨页面数据同步方式；没有可留空', '特殊边界（可选）': '例如：超长文本、附件预览、未知枚举、并发操作和离开未保存',
  '接口名称': '例如：查询设备列表', '请求方式与路径': '例如：GET /api/devices', '调用时机': '例如：页面初始化、查询、提交、删除或导出',
  '请求参数': '例如：pageNo（number，必填，页码）、keyword（string，选填，搜索关键词）', '返回数据格式': '说明成功标识、提示字段和数据字段的类型、含义及示例',
  '分页与排序（可选）': '说明请求字段、响应字段和默认排序；不涉及可留空', '补充说明（可选）': '说明下载、跨页面同步或防重复提交等要求；没有可留空'
}

const Field = ({ label, value, onChange, multiline = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean }) => <Form.Item label={label}>{multiline ? <Input.TextArea aria-label={label} placeholder={placeholderByLabel[label]} value={value} onChange={(event) => onChange(event.target.value)} rows={4} /> : <Input aria-label={label} placeholder={placeholderByLabel[label]} value={value} onChange={(event) => onChange(event.target.value)} />}</Form.Item>

const CodeField = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => <Form.Item label="返回数据格式"><Input.TextArea aria-label="返回数据格式" className="code-input" placeholder={'例如：{\n  "code": 0,\n  "data": []\n}'} value={value} rows={10} onChange={(event) => onChange(event.target.value)} onKeyDown={(event) => { if (event.key !== 'Tab') return; event.preventDefault(); const input = event.currentTarget; const next = `${value.slice(0, input.selectionStart)}  ${value.slice(input.selectionEnd)}`; onChange(next); window.setTimeout(() => input.setSelectionRange(input.selectionStart + 2, input.selectionStart + 2)) }} /></Form.Item>

const MultiSelect = ({ label, value, options, onChange, emptyText }: { label: string; value: string[]; options: string[]; onChange: (value: string[]) => void; emptyText: string }) => <Form.Item label={label}><Select aria-label={label} mode="multiple" value={value} onChange={onChange} options={options.map((option) => ({ label: option, value: option }))} placeholder={options.length === 0 ? emptyText : `请选择${label}`} /></Form.Item>

const sectionLabels = { modules: '子页面模块', displayBlocks: '展示区块', interactions: '交互条目', apis: '接口条目' } as const

export function PrdForm({ section, document, onChange }: { section: Section; document: PrdDocument; onChange: (document: PrdDocument) => void }) {
  const overview = (key: keyof PrdDocument['overview']) => (value: string) => onChange({ ...document, overview: { ...document.overview, [key]: value } })
  const visual = (key: keyof PrdDocument['visual']) => (value: string) => onChange({ ...document, visual: { ...document.visual, [key]: value } })
  const states = (key: keyof PrdDocument['states']) => (value: string) => onChange({ ...document, states: { ...document.states, [key]: value } })
  const repeated = <T extends { id: string }>(key: 'modules' | 'displayBlocks' | 'interactions' | 'apis', entries: T[], fields: Array<[keyof T, string, boolean?]>, empty: T, extra?: (entry: T, update: (next: T) => void) => React.ReactNode) => <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
    <Button type="primary" onClick={() => onChange({ ...document, [key]: [...entries, empty] })}>新增{sectionLabels[key]}</Button>
    {entries.map((entry, index) => {
      const update = (next: T) => { const items = entries.slice(); items[index] = next; onChange({ ...document, [key]: items }) }
      return <Card key={entry.id} title={`${sectionLabels[key]} ${index + 1}`} extra={<Space><Button onClick={() => onChange({ ...document, [key]: [...entries, { ...entry, id: crypto.randomUUID() }] })}>复制</Button><Button danger onClick={() => { if (window.confirm('确定删除此条目吗？')) onChange({ ...document, [key]: entries.filter((item) => item.id !== entry.id) }) }}>删除</Button></Space>}>
        {fields.map(([field, label, multiline = true]) => <Field key={String(field)} label={label} value={String(entry[field])} onChange={(value) => update({ ...entry, [field]: value })} multiline={multiline} />)}
        {extra?.(entry, update)}
      </Card>
    })}
  </Space>
  const apiOptions = document.apis.map((api) => api.name).filter(Boolean)
  const blockOptions = document.displayBlocks.map((block) => block.name).filter(Boolean)
  return <main className="form" data-testid="prd-form" style={{ minWidth: 560 }}><h1>{section}</h1><Form layout="vertical" component="div">
    {section === '页面概览' && <>{(['name', 'folderName', 'location', 'pageType', 'goal', 'entryContext', 'references'] as const).map((key) => <Field key={key} label={{ name: '页面名称', folderName: '页面文件夹名称（可选）', location: '页面位置', pageType: '页面类型', goal: '页面目标', entryContext: '进入方式与上下文', references: '关联需求、原型或参考页面（可选）' }[key]} value={document.overview[key]} onChange={overview(key)} multiline={['goal', 'entryContext', 'references'].includes(key)} />)}</>}
    {section === '视觉与布局' && <><Field label="设计稿／截图／参考链接（可选）" value={document.visual.reference} onChange={visual('reference')} /><Field label="页面布局与区块说明" value={document.visual.layout} onChange={visual('layout')} multiline /><Field label="样式与交互偏好（可选）" value={document.visual.stylePreference} onChange={visual('stylePreference')} multiline /></>}
    {section === '交互内容' && repeated<Interaction>('interactions', document.interactions, [['name', '交互名称', false], ['trigger', '触发方式', false], ['precondition', '前置条件（可选）'], ['flow', '交互流程与结果'], ['validation', '表单校验、二次确认或风险提示（可选）'], ['success', '成功后的页面变化'], ['failure', '失败后的提示或恢复方式（可选）']], { id: crypto.randomUUID(), name: '', trigger: '', precondition: '', flow: '', validation: '', success: '', failure: '', apiNames: [] }, (entry, update) => <MultiSelect label="关联接口名称" value={entry.apiNames} options={apiOptions} onChange={(apiNames) => update({ ...entry, apiNames })} emptyText="请先新增接口信息" />)}
    {section === '子页面模块' && repeated<ModuleItem>('modules', document.modules, [['name', '模块名称', false], ['type', '模块类型', false], ['purpose', '业务用途'], ['openContext', '打开方式与上下文'], ['content', '展示或表单内容'], ['loading', '数据加载（可选）'], ['submit', '提交或操作'], ['completed', '完成后的变化'], ['states', '特殊状态（可选）']], { id: crypto.randomUUID(), name: '', type: '', purpose: '', openContext: '', content: '', loading: '', submit: '', completed: '', states: '', tables: [] }, (entry, update) => <ContentTableEditor label="展示或表单内容" tables={entry.tables} onChange={(tables) => update({ ...entry, tables })} />)}
    {section === '展示内容' && repeated<DisplayBlock>('displayBlocks', document.displayBlocks, [['name', '区块名称', false], ['type', '区块类型', false], ['fields', '展示字段或列'], ['defaultContent', '默认内容与排序（可选）'], ['source', '数据来源'], ['visibleWhen', '可见条件（可选）']], { id: crypto.randomUUID(), name: '', type: '', fields: '', defaultContent: '', source: '', visibleWhen: '', tables: [] }, (entry, update) => <ContentTableEditor label="展示字段或列" tables={entry.tables} onChange={(tables) => update({ ...entry, tables })} />)}
    {section === '接口信息' && repeated<ApiItem>('apis', document.apis, [['name', '接口名称'], ['methodPath', '请求方式与路径'], ['timing', '调用时机'], ['pagination', '分页与排序（可选）'], ['notes', '补充说明（可选）']], { id: crypto.randomUUID(), name: '', related: [], methodPath: '', timing: '', requestParameters: '', response: '', pagination: '', notes: '', requestParameterTables: [createContentTable()] }, (entry, update) => <><ContentTableEditor fixed label="请求参数" tables={entry.requestParameterTables} onChange={(requestParameterTables) => update({ ...entry, requestParameterTables: requestParameterTables.slice(0, 1) })} /><CodeField value={entry.response} onChange={(response) => update({ ...entry, response })} /><MultiSelect label="关联展示区块／交互" value={entry.related} options={blockOptions} onChange={(related) => update({ ...entry, related })} emptyText="请先新增展示区块" /></>)}
    {section === '页面状态与边界' && <>{(['loading', 'empty', 'error', 'refresh', 'boundaries'] as const).map((key) => <Field key={key} label={{ loading: '首次加载', empty: '空数据', error: '接口异常', refresh: '数据刷新与跨页面同步（可选）', boundaries: '特殊边界（可选）' }[key]} value={document.states[key]} onChange={states(key)} multiline />)}</>}
  </Form></main>
}
