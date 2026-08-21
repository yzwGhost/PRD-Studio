# PRD Studio

离线 Electron 桌面应用：按“页面生成需求”模板可视化填写 PRD，实时预览 Markdown，并使用系统保存窗口选择路径导出 `.md` 文件。

## 运行

```powershell
npm install
npm run dev
```

## 验证与构建

```powershell
npm test
npm run typecheck
npm run build
```

## 使用方式

1. 在左栏选择模板章节，在中间表单填写内容。
2. 右栏会即时显示最终 Markdown。
3. 可新增和删除子页面模块、展示区块、交互条目与接口条目。
4. 点击“导出 Markdown”，填写页面名称后，在系统窗口选择保存位置与文件名。

草稿自动保存于本机应用数据目录，重新打开应用会恢复最近一次草稿。
