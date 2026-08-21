# PRD 可视化编辑器 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an offline Electron desktop editor that turns a structured PRD form into previewable and exportable Markdown.

**Architecture:** Electron's main process owns native dialogs and local filesystem operations. A React renderer owns the `PrdDocument` editing state and passes only typed IPC requests through a preload bridge; one pure Markdown generator powers both preview and export.

**Tech Stack:** Electron, electron-vite, React, TypeScript, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-08-21-prd-visual-editor-design.md`

## Global Constraints

- The application is offline-only: no accounts, cloud sync, remote APIs, or server storage.
- Use Electron's native save dialog to let users choose an export folder and filename.
- Never expose Node.js or Electron IPC directly to the renderer; use a narrowly typed preload API.
- Save only the most recent draft to Electron's `userData` directory with UTF-8 encoding.
- Export Markdown in UTF-8 and generate preview/export content with the same pure function.
- The primary target is Windows with Chromium-based Electron.

---

## File structure

- `package.json`: Electron/Vite scripts and dependencies.
- `electron.vite.config.ts`: main, preload, and renderer build configuration.
- `src/shared/prd.ts`: document types, initial state, clone helper, and Markdown generator.
- `src/shared/prd.test.ts`: unit tests for Markdown output and document helpers.
- `src/main/draft-store.ts`: `userData` draft read/write implementation.
- `src/main/export-prd.ts`: native save dialog and file writing implementation.
- `src/main/index.ts`: Electron lifecycle and IPC handler registration.
- `src/preload/index.ts`: typed, minimal `window.prdStudio` bridge.
- `src/preload/index.d.ts`: renderer-visible definition of the bridge API.
- `src/renderer/src/App.tsx`: three-column application composition and draft orchestration.
- `src/renderer/src/components/SectionSidebar.tsx`: navigation and completion indicator.
- `src/renderer/src/components/PrdForm.tsx`: fixed-section fields and repeatable-item operations.
- `src/renderer/src/components/MarkdownPreview.tsx`: independent-scroll Markdown text preview.
- `src/renderer/src/index.css`: desktop layout and form styles.
- `src/renderer/src/App.test.tsx`: renderer interaction tests.

### Task 1: Scaffold Electron application and shared PRD domain

**Files:**
- Create: `package.json`
- Create: `electron.vite.config.ts`
- Create: `tsconfig.json`
- Create: `src/shared/prd.ts`
- Create: `src/shared/prd.test.ts`

**Interfaces:**
- Produces: `PrdDocument`, `RepeatableItem`, `createEmptyPrd(): PrdDocument`, `cloneItem<T extends RepeatableItem>(item: T): T`, and `generateMarkdown(document: PrdDocument): string`.

- [ ] **Step 1: Write the failing domain tests**

```ts
import { createEmptyPrd, generateMarkdown } from './prd'

it('renders fixed template headings and entered page overview fields', () => {
  const document = createEmptyPrd()
  document.overview.name = '设备台账'
  document.overview.location = '资源管理／资源台账'
  expect(generateMarkdown(document)).toContain('# 页面生成需求')
  expect(generateMarkdown(document)).toContain('- 页面名称：设备台账')
  expect(generateMarkdown(document)).toContain('- 页面位置：资源管理／资源台账')
})

it('renders every repeatable interaction item', () => {
  const document = createEmptyPrd()
  document.interactions.push({ id: 'interaction-1', name: '查询', trigger: '按钮', flow: '刷新列表', apiNames: '查询接口' })
  expect(generateMarkdown(document)).toContain('### 交互条目')
  expect(generateMarkdown(document)).toContain('- 交互名称：查询')
})
```

- [ ] **Step 2: Run the tests and verify failure**

Run: `npm test -- src/shared/prd.test.ts`

Expected: FAIL because the shared module and test script do not exist.

- [ ] **Step 3: Create the project configuration and minimal domain implementation**

```ts
export type Interaction = { id: string; name: string; trigger: string; flow: string; apiNames: string }
export type PrdDocument = {
  overview: { name: string; folderName: string; location: string; pageType: string; goal: string; entryContext: string; references: string }
  visual: { reference: string; layout: string; stylePreference: string }
  modules: Array<Record<string, string> & { id: string }>
  displayBlocks: Array<Record<string, string> & { id: string }>
  interactions: Interaction[]
  states: { loading: string; empty: string; error: string; refresh: string; boundaries: string }
  apis: Array<Record<string, string> & { id: string }>
}
export const createEmptyPrd = (): PrdDocument => ({ overview: { name: '', folderName: '', location: '', pageType: '', goal: '', entryContext: '', references: '' }, visual: { reference: '', layout: '', stylePreference: '' }, modules: [], displayBlocks: [], interactions: [], states: { loading: '', empty: '', error: '', refresh: '', boundaries: '' }, apis: [] })
export const cloneItem = <T extends { id: string }>(item: T): T => ({ ...item, id: crypto.randomUUID() })
export const generateMarkdown = (document: PrdDocument): string => `# 页面生成需求\n\n## 1. 页面概览\n\n- 页面名称：${document.overview.name}\n- 页面位置：${document.overview.location}\n\n## 5. 交互内容\n\n${document.interactions.map(item => `### 交互条目\n\n- 交互名称：${item.name}\n- 触发方式：${item.trigger}\n- 交互流程与结果：${item.flow}\n- 关联接口名称：${item.apiNames}`).join('\n\n')}`
```

Complete the generator with every fixed field and repeatable module, display block, interaction, and API field from the source template, retaining source order and headings.

- [ ] **Step 4: Run domain tests and type checking**

Run: `npm test -- src/shared/prd.test.ts && npm run typecheck`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json electron.vite.config.ts tsconfig.json src/shared
git commit -m "feat: scaffold PRD editor domain"
```

### Task 2: Implement local draft persistence and native export

**Files:**
- Create: `src/main/draft-store.ts`
- Create: `src/main/export-prd.ts`
- Create: `src/main/index.ts`
- Create: `src/preload/index.ts`
- Create: `src/preload/index.d.ts`
- Test: `src/main/draft-store.test.ts`
- Test: `src/main/export-prd.test.ts`

**Interfaces:**
- Consumes: `PrdDocument` from `src/shared/prd.ts`.
- Produces: preload API `loadDraft(): Promise<PrdDocument | null>`, `saveDraft(document: PrdDocument): Promise<void>`, and `exportMarkdown(defaultName: string, content: string): Promise<{ status: 'saved'; path: string } | { status: 'cancelled' } | { status: 'error'; message: string }>`.

- [ ] **Step 1: Write failing main-process tests with injected Electron dependencies**

```ts
it('writes and reloads the latest draft as UTF-8 JSON', async () => {
  const store = createDraftStore('/tmp/prd-studio')
  const document = createEmptyPrd()
  document.overview.name = '测试页面'
  await store.save(document)
  await expect(store.load()).resolves.toEqual(document)
})

it('writes Markdown to the file selected in the native dialog', async () => {
  const exporter = createExporter({ showSaveDialog: vi.fn().mockResolvedValue({ canceled: false, filePath: '/tmp/a.md' }), writeFile: vi.fn().mockResolvedValue(undefined) })
  await expect(exporter.export('a.md', '# 内容')).resolves.toEqual({ status: 'saved', path: '/tmp/a.md' })
})
```

- [ ] **Step 2: Run main-process tests and verify failure**

Run: `npm test -- src/main/draft-store.test.ts src/main/export-prd.test.ts`

Expected: FAIL because persistence and export modules do not exist.

- [ ] **Step 3: Implement filesystem modules and IPC bridge**

```ts
export const createDraftStore = (directory: string) => ({
  load: async () => JSON.parse(await readFile(join(directory, 'latest-prd.json'), 'utf8')) as PrdDocument,
  save: async (document: PrdDocument) => { await mkdir(directory, { recursive: true }); await writeFile(join(directory, 'latest-prd.json'), JSON.stringify(document), 'utf8') }
})
```

Implement `createExporter` around injected `showSaveDialog` and `writeFile`, return `cancelled` if canceled, and convert thrown errors to `{ status: 'error', message }`. Register the three handlers in `src/main/index.ts` using `app.getPath('userData')`; expose only those handlers with `contextBridge.exposeInMainWorld('prdStudio', api)` in preload. Add this renderer type declaration:

```ts
declare global {
  interface Window {
    prdStudio: {
      loadDraft(): Promise<PrdDocument | null>
      saveDraft(document: PrdDocument): Promise<void>
      exportMarkdown(defaultName: string, content: string): Promise<ExportResult>
    }
  }
}
export {}
```

- [ ] **Step 4: Run main-process tests and type checking**

Run: `npm test -- src/main/draft-store.test.ts src/main/export-prd.test.ts && npm run typecheck`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/main src/preload
git commit -m "feat: add local drafts and native markdown export"
```

### Task 3: Build the three-column renderer and draft lifecycle

**Files:**
- Create: `src/renderer/src/App.tsx`
- Create: `src/renderer/src/components/SectionSidebar.tsx`
- Create: `src/renderer/src/components/PrdForm.tsx`
- Create: `src/renderer/src/components/MarkdownPreview.tsx`
- Create: `src/renderer/src/index.tsx`
- Create: `src/renderer/src/index.css`
- Test: `src/renderer/src/App.test.tsx`

**Interfaces:**
- Consumes: shared `PrdDocument`, `createEmptyPrd`, `cloneItem`, `generateMarkdown`, and `window.prdStudio` from Task 2.
- Produces: desktop editor UI with left navigation, center form, right preview, and debounced save lifecycle.

- [ ] **Step 1: Write failing renderer tests**

```tsx
it('updates preview from the page-name input', async () => {
  render(<App />)
  await userEvent.type(await screen.findByLabelText('页面名称'), '巡检任务')
  expect(screen.getByTestId('markdown-preview')).toHaveTextContent('- 页面名称：巡检任务')
})

it('adds and removes an interaction after confirmation', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: '新增交互条目' }))
  expect(screen.getAllByLabelText('交互名称')).toHaveLength(1)
})
```

- [ ] **Step 2: Run renderer tests and verify failure**

Run: `npm test -- src/renderer/src/App.test.tsx`

Expected: FAIL because the renderer components do not exist.

- [ ] **Step 3: Implement renderer components and lifecycle**

```tsx
const [document, setDocument] = useState(createEmptyPrd)
const markdown = useMemo(() => generateMarkdown(document), [document])
useEffect(() => { window.prdStudio.loadDraft().then(draft => draft && setDocument(draft)) }, [])
useEffect(() => {
  const timer = window.setTimeout(() => void window.prdStudio.saveDraft(document), 500)
  return () => window.clearTimeout(timer)
}, [document])
```

Implement the sidebar section selection and completion count, form controls for all template fields, repeatable add/clone/remove operations, a browser confirmation for removal, and an independent-scroll `<pre data-testid="markdown-preview">` panel. Use accessible labels matching the template field names.

- [ ] **Step 4: Run renderer tests, all tests, and production build**

Run: `npm test && npm run typecheck && npm run build`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/renderer
git commit -m "feat: add visual PRD editor"
```

### Task 4: Add export UX, error states, and end-to-end validation

**Files:**
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/index.css`
- Modify: `src/renderer/src/App.test.tsx`
- Create: `README.md`

**Interfaces:**
- Consumes: `window.prdStudio.exportMarkdown(defaultName, content)` from Task 2 and generated Markdown from Task 1.
- Produces: export feedback, new-document protection, and user-facing launch instructions.

- [ ] **Step 1: Write failing UX tests**

```tsx
it('does not export without a page name', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: '导出 Markdown' }))
  expect(await screen.findByText('请先填写页面名称')).toBeVisible()
})

it('shows the saved path returned by native export', async () => {
  window.prdStudio.exportMarkdown = vi.fn().mockResolvedValue({ status: 'saved', path: 'D:/PRD/设备台账.md' })
  render(<App />)
  await userEvent.type(await screen.findByLabelText('页面名称'), '设备台账')
  await userEvent.click(screen.getByRole('button', { name: '导出 Markdown' }))
  expect(await screen.findByText('已保存至 D:/PRD/设备台账.md')).toBeVisible()
})
```

- [ ] **Step 2: Run UX tests and verify failure**

Run: `npm test -- src/renderer/src/App.test.tsx`

Expected: FAIL because export validation and feedback are absent.

- [ ] **Step 3: Implement export and error feedback**

Implement the export click handler to require `document.overview.name.trim()`, call the preload export API with `${name}.md` and `markdown`, show saved, canceled, and error messages, and retain the document in all cases. Mark the draft dirty on input, clear it after successful export, and require `window.confirm('当前内容尚未导出，确定新建 PRD 吗？')` before replacing a dirty document. Document `npm install`, `npm run dev`, `npm test`, and `npm run build` in `README.md`.

- [ ] **Step 4: Run the complete verification suite**

Run: `npm test && npm run typecheck && npm run build`

Expected: PASS.

- [ ] **Step 5: Manually validate the packaged application**

Run: `npm run dev`

Expected: Electron opens; enter a page name, verify right preview updates, add/copy/delete each repeatable type, restart to verify draft restoration, export to a selected directory, and verify the saved UTF-8 file matches the preview.

- [ ] **Step 6: Commit**

```bash
git add src/renderer README.md
git commit -m "feat: complete PRD export experience"
```
