export const tools = [
  { id: 'json', name: 'JSON 格式化', description: '格式化、验证 JSON 数据', actions: ['格式化'] },
  { id: 'base64', name: 'Base64', description: 'Base64 编码与解码', actions: ['编码', '解码'] },
  { id: 'url', name: 'URL 编解码', description: 'URL 编码与解码', actions: ['编码', '解码'] },
  { id: 'uuid', name: 'UUID 生成器', description: '生成 UUID v4', actions: ['生成', '重新生成'] },
  { id: 'timestamp', name: '时间戳', description: 'Unix 时间戳转换（北京时间）', actions: ['转换', '当前时间'] },
  { id: 'jwt', name: 'JWT 解码', description: '在浏览器中查看令牌的 Header 和 Payload', actions: ['解码'] },
  { id: 'color', name: '颜色转换', description: '把 HEX 转为 RGB 和 HSL', actions: ['转换'] },
] as const

type Tool = typeof tools[number]['id']
const decodeUtf8 = (input: string) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(input), value => value.charCodeAt(0)))
const encodeUtf8 = (input: string) => btoa(Array.from(new TextEncoder().encode(input), value => String.fromCharCode(value)).join(''))

function colorValues(input: string) {
  const hex = input.trim().replace(/^#/, '')
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) throw new Error('请输入 3 位或 6 位 HEX 颜色。')
  const full = hex.length === 3 ? [...hex].map(value => value.repeat(2)).join('') : hex
  const values = full.match(/../g)!.map(value => parseInt(value, 16))
  const [r, g, b] = values.map(value => value / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const lightness = (max + min) / 2
  const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0
  const hue = delta ? max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta : 0
  return `#${full.toLowerCase()}\nrgb(${values.join(', ')})\nhsl(${Math.round((hue * 60 + 360) % 360)}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`
}

export function convertTool(tool: Tool, input: string, action: string) {
  try {
    switch (tool) {
      case 'json': return JSON.stringify(JSON.parse(input), null, 2)
      case 'base64': return action === '编码' ? encodeUtf8(input) : decodeUtf8(input.trim())
      case 'url': return action === '编码' ? encodeURIComponent(input) : decodeURIComponent(input)
      case 'uuid': return crypto.randomUUID()
      case 'timestamp': {
        if (!/^-?\d+$/.test(input.trim())) throw new Error('请输入有效的 Unix 时间戳。')
        const stamp = Number(input)
        const date = new Date(Math.abs(stamp) < 1e12 ? stamp * 1000 : stamp)
        if (Number.isNaN(date.getTime())) throw new Error('时间戳超出支持的范围。')
        return date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
      }
      case 'jwt': {
        const parts = input.trim().split('.')
        if (parts.length !== 3) throw new Error('无效的 JWT 格式。')
        const [header, payload] = parts.slice(0, 2).map(value => JSON.parse(decodeUtf8(value.replaceAll('-', '+').replaceAll('_', '/'))))
        return `Header\n${JSON.stringify(header, null, 2)}\n\nPayload\n${JSON.stringify(payload, null, 2)}`
      }
      case 'color': return colorValues(input)
    }
  } catch (error) {
    if (tool === 'timestamp' || tool === 'color') throw error
    const messages = { json: '输入不是有效的 JSON。', base64: '输入无法完成 Base64 转换。', url: '输入无法进行 URL 转换。', uuid: '当前环境无法安全生成 UUID。', jwt: '输入不是有效的 JWT。' }
    throw new Error(messages[tool])
  }
}
