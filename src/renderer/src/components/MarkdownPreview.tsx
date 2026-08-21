export function MarkdownPreview({ markdown }: { markdown: string }) {
  return <aside className="preview"><div className="panel-title">Markdown 实时预览</div><pre data-testid="markdown-preview">{markdown}</pre></aside>
}
