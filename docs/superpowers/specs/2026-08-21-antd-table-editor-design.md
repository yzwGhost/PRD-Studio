# PRD Studio Ant Design 翻新与结构化表格设计

## 目标

将现有 PRD Studio 的视觉与表单交互统一为 Ant Design 风格；将模板字段的 placeholder 改为针对性填写提示；为子页面模块和展示区块增加可编辑、可导出的结构化 Markdown 表格。

## 范围

- 使用 Ant Design 的布局、菜单、卡片、按钮、表单、输入框、选择器和表格重构渲染端界面。
- 重写所有表单项 placeholder，使其与 `page-generation-requirements.md` 的填写说明一致。
- 在子页面模块的“展示或表单内容”和展示区块的“展示字段或列”下支持添加任意数量的表格。
- 每张表格支持编辑标题、列名和单元格；支持增删行、列及整张表格。
- 在实时预览与导出 Markdown 中生成标准 Markdown 表格。

不包含代码签名、图标设计或其他 PRD 字段的业务语义校验。

## 数据模型

新增通用表格类型：

```ts
type ContentTable = {
  id: string
  title: string
  columns: string[]
  rows: string[][]
}
```

`ModuleItem` 新增 `tables: ContentTable[]`，用于“展示或表单内容”；`DisplayBlock` 新增 `tables: ContentTable[]`，用于“展示字段或列”。新建表格默认为 2 列、2 行。每张表格至少保留 1 列与 1 行。

草稿归一化会为旧版条目补充空 `tables`，并规整不完整行数据，以确保已有草稿能恢复。

## 表格编辑器

新增独立的 `ContentTableEditor` 组件：

- 顶部提供“添加表格”操作；一个内容区域可包含任意多张表格。
- 每张表格放入 Ant Design `Card`，标题可编辑，并可删除整张表格（删除前二次确认）。
- 列标题使用可编辑输入框；可在表格末尾新增列，亦可逐列删除。
- 行单元格使用输入框编辑；可在末尾新增行，亦可逐行删除。
- 最后一行或列的删除按钮禁用，保证数据结构有效。
- 表格编辑变化通过父级 `onChange` 立即回写 `PrdDocument`，触发现有 Markdown 实时预览与自动保存机制。

## Markdown 导出

原有“展示或表单内容”和“展示字段或列”文本仍以原格式导出。若存在非空表格，则在其后追加：

1. 表格标题（Markdown 四级标题）；
2. 表头行；
3. 分隔行；
4. 数据行。

单元格的管道符、换行和反斜杠会转义，避免破坏 Markdown 表格。标题为空时不额外输出标题；没有有效表格时保持现有导出结果。

## Ant Design 界面翻新

- 应用采用 Ant Design `Layout`：`Header` 放置操作与保存状态，`Sider` 提供区块导航，主编辑区与预览区使用响应式分栏。
- 导航改为 Ant Design `Menu`，重复条目改为 `Card`，新增/复制/删除/导出改用带清晰层级的 `Button`。
- 现有 `Form`、`Form.Item`、`Input`、`Input.TextArea` 和 `Select` 继续作为编辑控件；表格采用 Ant Design `Table` 及可编辑单元格。
- 保留深色 Markdown 预览，改善面板间距、边框、滚动和窄窗口下的可用性。

## Placeholder 规则

每个字段提供模板语义对应的提示或示例，不使用通用“请填写”。例如：

- 页面类型：`例如：列表页、详情页、配置页、表单页、弹窗或抽屉`
- 页面目标：`说明用户希望在本页面完成的业务目标`
- 展示或表单内容：`说明字段、必填规则、默认值、编辑限制与联动规则`
- 展示字段或列：`说明字段名称、数据字段及展示格式；可在下方添加字段表`
- 请求参数：`例如：pageNo（number，必填，页码）、keyword（string，选填，搜索关键词）`

其他 placeholder 使用模板内相应字段的填写说明，且可选项明确标注可留空。

## 错误处理与测试

- 表格删除操作在浏览器确认框确认后执行；无行列可继续删除时，相关操作按钮禁用。
- 自动保存、导出和旧草稿兼容的错误处理沿用现有行为。
- 在共享逻辑测试中覆盖 Markdown 表格生成、特殊字符转义和旧草稿归一化。
- 在渲染测试中覆盖添加表格、增删行列和预览更新。
- 完成后运行 `npm test`、`npm run typecheck`、`npm run build` 和 `npm run package:win`。
