import { describe, expect, it } from 'vitest'
import { createEmptyPrd, generateMarkdown, normalizePrdDocument } from './prd'

describe('generateMarkdown', () => {
  it('renders the overview fields in the PRD template', () => {
    const document = createEmptyPrd()
    document.overview.name = '设备台账'
    document.overview.location = '资源管理／资源台账'
    document.overview.goal = '统一维护设备信息'

    const markdown = generateMarkdown(document)

    expect(markdown).toContain('# 页面生成需求')
    expect(markdown).toContain('## 1. 页面概览')
    expect(markdown).toContain('- 页面名称：设备台账')
    expect(markdown).toContain('- 页面位置：资源管理／资源台账')
    expect(markdown).toContain('- 页面目标：统一维护设备信息')
  })

  it('renders all values for a repeatable interaction item', () => {
    const document = createEmptyPrd()
    document.interactions.push({
      id: 'interaction-1',
      name: '查询台账',
      trigger: '按钮',
      precondition: '已填写筛选条件',
      flow: '刷新列表',
      validation: '无',
      success: '更新局部数据',
      failure: '提示失败原因',
      apiNames: ['查询台账接口']
    })

    const markdown = generateMarkdown(document)

    expect(markdown).toContain('## 5. 交互内容')
    expect(markdown).toContain('### 交互条目')
    expect(markdown).toContain('- 交互名称：查询台账')
    expect(markdown).toContain('- 关联接口名称：查询台账接口')
  })

  it('upgrades legacy string relationship fields to selections', () => {
    const legacy = createEmptyPrd() as unknown as { interactions: Array<{ apiNames: string }>; apis: Array<{ related: string }> }
    legacy.interactions = [{ apiNames: '查询接口、详情接口' }]
    legacy.apis = [{ related: '设备列表' }]

    const document = normalizePrdDocument(legacy)

    expect(document.interactions[0].apiNames).toEqual(['查询接口', '详情接口'])
    expect(document.apis[0].related).toEqual(['设备列表'])
  })

  it('exports module and display tables as escaped Markdown tables', () => {
    const document = createEmptyPrd() as any
    document.modules = [{
      id: 'module-1', name: '编辑设备', type: '', purpose: '', openContext: '', content: '填写设备信息',
      loading: '', submit: '', completed: '', states: '',
      tables: [{ id: 'table-1', title: '字段定义', columns: ['字段|名称', '规则'], rows: [['device\\name', '必填\n展示']] }]
    }]
    document.displayBlocks = [{
      id: 'block-1', name: '设备列表', type: '', fields: '展示设备字段', defaultContent: '', source: '', visibleWhen: '',
      tables: [{ id: 'table-2', title: '', columns: ['列'], rows: [['值']] }]
    }]

    const markdown = generateMarkdown(document)

    expect(markdown).toContain('#### 字段定义')
    expect(markdown).toContain('| 字段\\|名称 | 规则 |')
    expect(markdown).toContain('| device\\\\name | 必填<br/>展示 |')
    expect(markdown).toContain('| 列 |\n| --- |\n| 值 |')
  })

  it('normalizes legacy items with empty table arrays and rectangular rows', () => {
    const result = normalizePrdDocument({
      ...createEmptyPrd(),
      modules: [{ id: 'module-1', name: '', type: '', purpose: '', openContext: '', content: '', loading: '', submit: '', completed: '', states: '' }],
      displayBlocks: [{ id: 'block-1', name: '', type: '', fields: '', defaultContent: '', source: '', visibleWhen: '', tables: [{ id: 'table-1', title: '', columns: ['A', 'B'], rows: [['x']] }] }]
    })

    expect((result.modules[0] as any).tables).toEqual([])
    expect((result.displayBlocks[0] as any).tables[0].rows).toEqual([['x', '']])
  })

  it('places request parameter tables directly after the request parameter label', () => {
    const document = createEmptyPrd() as any
    document.apis = [{
      id: 'api-1', name: '查询设备', related: [], methodPath: 'GET /api/devices', timing: '', requestParameters: '分页参数', response: '{\n  "code": 0\n}', pagination: '', notes: '',
      requestParameterTables: [{ id: 'table-1', title: '请求字段', columns: ['参数名', '类型'], rows: [['pageNo', 'number']] }]
    }]

    const markdown = generateMarkdown(document)

    expect(markdown.indexOf('- 请求参数：分页参数')).toBeLessThan(markdown.indexOf('#### 请求字段'))
    expect(markdown.indexOf('#### 请求字段')).toBeLessThan(markdown.indexOf('- 返回数据格式：'))
  })

  it('upgrades legacy APIs with a default request parameter table', () => {
    
    expect(normalizePrdDocument({ ...createEmptyPrd(), apis: [{ id: 'api-1', name: '', related: [], methodPath: '', timing: '', requestParameters: '', response: '', pagination: '', notes: '' }] } as any).apis[0] as any).toMatchObject({ requestParameterTables: [expect.objectContaining({ columns: ['列 1', '列 2'] })] })
  })

  it('exports API response formats as a fenced JSON code block', () => {
    const document = createEmptyPrd() as any
    document.apis = [{ id: 'api-1', name: '查询设备', related: [], methodPath: '', timing: '', requestParameters: '', response: '{\n  "code": 0\n}', pagination: '', notes: '', requestParameterTables: [] }]

    expect(generateMarkdown(document)).toContain('- 返回数据格式：\n```json\n{\n  "code": 0\n}\n```')
  })
})
