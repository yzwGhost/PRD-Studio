import { Menu } from 'antd'

const sections = ['页面概览', '视觉与布局', '子页面模块', '展示内容', '交互内容', '页面状态与边界', '接口信息'] as const
export type Section = typeof sections[number]

export function SectionSidebar({ active, onSelect }: { active: Section; onSelect: (section: Section) => void }) {
  return <nav aria-label="PRD 章节"><Menu mode="inline" selectedKeys={[active]} items={sections.map((section, index) => ({ key: section, label: `${index + 1}. ${section}` }))} onClick={({ key }) => onSelect(key as Section)} /></nav>
}
