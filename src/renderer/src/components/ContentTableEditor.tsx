import { Button, Card, Form, Input, Popconfirm, Space, Table, Typography } from 'antd'
import type { ContentTable } from '../../../shared/prd'
import { createContentTable } from '../../../shared/prd'

type Props = {
  label: string
  tables: ContentTable[]
  onChange: (tables: ContentTable[]) => void
  fixed?: boolean
}

export function ContentTableEditor({ label, tables, onChange, fixed = false }: Props) {
  const updateTable = (index: number, next: ContentTable) => onChange(tables.map((table, itemIndex) => itemIndex === index ? next : table))

  return <Form.Item label={fixed ? label : `${label}表格`}>
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      {!fixed && <Button onClick={() => onChange([...tables, createContentTable()])}>添加表格</Button>}
      {tables.map((table, tableIndex) => {
        const updateCell = (rowIndex: number, columnIndex: number, value: string) => {
          const rows = table.rows.map((row, currentRow) => currentRow === rowIndex ? row.map((cell, currentColumn) => currentColumn === columnIndex ? value : cell) : row)
          updateTable(tableIndex, { ...table, rows })
        }
        const removeColumn = (columnIndex: number) => updateTable(tableIndex, {
          ...table,
          columns: table.columns.filter((_, index) => index !== columnIndex),
          rows: table.rows.map((row) => row.filter((_, index) => index !== columnIndex))
        })
        const columns = [
          ...table.columns.map((column, columnIndex) => ({
            title: <Space size={4}><Input aria-label={`列名 ${columnIndex + 1}`} value={column} onChange={(event) => updateTable(tableIndex, { ...table, columns: table.columns.map((item, index) => index === columnIndex ? event.target.value : item) })} /><Button aria-label={`删除列 ${column}`} type="text" danger disabled={table.columns.length === 1} onClick={() => removeColumn(columnIndex)}>删除列</Button></Space>,
            key: `column-${columnIndex}`,
            render: (_: unknown, record: { cells: string[]; rowIndex: number }) => <Input aria-label={`第 ${record.rowIndex + 1} 行第 ${columnIndex + 1} 列`} value={record.cells[columnIndex]} onChange={(event) => updateCell(record.rowIndex, columnIndex, event.target.value)} />
          })),
          {
            title: '操作',
            key: 'actions',
            width: 88,
            render: (_: unknown, record: { rowIndex: number }) => <Button aria-label={`删除第 ${record.rowIndex + 1} 行`} type="text" danger disabled={table.rows.length === 1} onClick={() => updateTable(tableIndex, { ...table, rows: table.rows.filter((_, index) => index !== record.rowIndex) })}>删除</Button>
          }
        ]
        return <Card key={table.id} size="small" title={fixed ? undefined : <Input aria-label={`表格 ${tableIndex + 1} 标题`} placeholder="例如：字段定义" value={table.title} onChange={(event) => updateTable(tableIndex, { ...table, title: event.target.value })} />} extra={fixed ? undefined : <Popconfirm title="确定删除这张表格吗？" onConfirm={() => onChange(tables.filter((_, index) => index !== tableIndex))}><Button danger type="text">删除表格</Button></Popconfirm>}>
          <Table
            size="small"
            pagination={false}
            scroll={{ x: 'max-content' }}
            columns={columns}
            dataSource={table.rows.map((cells, rowIndex) => ({ key: `${table.id}-${rowIndex}`, cells, rowIndex }))}
          />
          <Space style={{ marginTop: 12 }}>
            <Button onClick={() => updateTable(tableIndex, { ...table, columns: [...table.columns, `列 ${table.columns.length + 1}`], rows: table.rows.map((row) => [...row, '']) })}>新增列</Button>
            <Button onClick={() => updateTable(tableIndex, { ...table, rows: [...table.rows, table.columns.map(() => '')] })}>新增行</Button>
            <Typography.Text type="secondary">可直接编辑表头和单元格</Typography.Text>
          </Space>
        </Card>
      })}
    </Space>
  </Form.Item>
}
