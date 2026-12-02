export const origin = 'https://blog.ybysn.org'
export const siteName = "凌's Blog"
export const siteDescription = '凌的原创技术笔记，记录自托管、开发工具、Windows 和编程实践。'

export const categories = [
  { id: 'network-proxy', name: '网络与代理', description: '代理服务器、CDN、网络优化与代理工具。', url: '/posts/category/network-proxy' },
  { id: 'server-infra', name: '服务器与基础设施', description: 'VPS 配置、SSH、SSL/TLS、自托管服务与服务器安全。', url: '/posts/category/server-infra' },
  { id: 'dev-tools', name: '开发工具', description: '命令行工具、开发环境、WSL 与效率提升。', url: '/posts/category/dev-tools' },
  { id: 'windows', name: 'Windows 技巧', description: 'Windows 使用技巧、激活、更新与注册表优化。', url: '/posts/category/windows' },
  { id: 'data-structures', name: '数据结构', description: 'Python 基础与数据结构学习笔记。', url: '/notes/data-structures' },
]

export interface Article {
  url: string
  title: string
  description: string
  date: string
  updated?: string
  category: string
  tags: string[]
  section?: string
  source?: string
}
