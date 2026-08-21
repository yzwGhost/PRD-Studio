import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Layout, Space, Typography } from 'antd'
import { createEmptyPrd, generateMarkdown, normalizePrdDocument, type PrdDocument } from '../../shared/prd'
import { MarkdownPreview } from './components/MarkdownPreview'
import { PrdForm } from './components/PrdForm'
import { SectionSidebar, type Section } from './components/SectionSidebar'

export default function App() {
  const [document, setDocument] = useState<PrdDocument>(createEmptyPrd)
  const [section, setSection] = useState<Section>('页面概览')
  const [message, setMessage] = useState('草稿会自动保存到本机')
  const [dirty, setDirty] = useState(false)
  const [editorWidth, setEditorWidth] = useState(52)
  const workspaceRef = useRef<HTMLDivElement>(null)
  const markdown = useMemo(() => generateMarkdown(document), [document])

  useEffect(() => { window.prdStudio.loadDraft().then((draft) => { if (draft) { setDocument(normalizePrdDocument(draft)); setMessage('已恢复本地草稿') } }).catch(() => setMessage('无法读取本地草稿')) }, [])
  useEffect(() => { if (!dirty) return; const timer = window.setTimeout(() => { void window.prdStudio.saveDraft(document).then(() => setMessage('已自动保存')).catch(() => setMessage('自动保存失败')) }, 500); return () => window.clearTimeout(timer) }, [document, dirty])
  useEffect(() => { const stored = Number(window.localStorage.getItem('prd-studio-editor-width')); if (stored >= 30 && stored <= 75) setEditorWidth(stored) }, [])
  useEffect(() => { window.localStorage.setItem('prd-studio-editor-width', String(editorWidth)) }, [editorWidth])

  const change = (next: PrdDocument) => { setDocument(next); setDirty(true) }
  const exportMarkdown = async () => {
    if (!document.overview.name.trim()) return setMessage('请先填写页面名称')
    const result = await window.prdStudio.exportMarkdown(`${document.overview.name.trim()}.md`, markdown)
    if (result.status === 'saved') { setDirty(false); setMessage(`已保存至 ${result.path}`) } else if (result.status === 'cancelled') setMessage('已取消导出'); else setMessage(`导出失败：${result.message}`)
  }
  const reset = () => { if (!dirty || window.confirm('当前内容尚未导出，确定新建 PRD 吗？')) { setDocument(createEmptyPrd()); setDirty(false); setMessage('已新建空白 PRD') } }
  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    const startX = event.clientX
    const startWidth = editorWidth
    const onMove = (move: PointerEvent) => {
      const workspaceWidth = workspaceRef.current?.getBoundingClientRect().width || 1000
      const editableWidth = Math.max(workspaceWidth - 236, 1)
      const next = startWidth + ((move.clientX - startX) / editableWidth) * 100
      setEditorWidth(Math.round(Math.min(75, Math.max(30, next))))
    }
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp) }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  return <Layout className="app">
    <Layout.Header className="app-header">
      <Space orientation="vertical" size={0}>
        <Typography.Title level={4}>PRD Studio</Typography.Title>
        <Typography.Text type="secondary">{message}</Typography.Text>
      </Space>
      <Space>
        <Button onClick={reset}>新建 PRD</Button>
        <Button onClick={() => navigator.clipboard.writeText(markdown).then(() => setMessage('Markdown 已复制'))}>复制 Markdown</Button>
        <Button type="primary" onClick={exportMarkdown}>导出 Markdown</Button>
      </Space>
    </Layout.Header>
    <Layout className="workspace" ref={workspaceRef}>
      <Layout.Sider width={236} theme="light" className="sidebar"><SectionSidebar active={section} onSelect={setSection} /></Layout.Sider>
      <Layout.Content data-testid="editor-pane" className="editor-pane" style={{ flexBasis: `${editorWidth}%` }}><PrdForm section={section} document={document} onChange={change} /></Layout.Content>
      <div className="splitter" role="separator" aria-label="调整编辑区与预览区宽度" aria-orientation="vertical" onPointerDown={startResize} />
      <Layout.Content className="preview-pane"><MarkdownPreview markdown={markdown} /></Layout.Content>
    </Layout>
  </Layout>
}
