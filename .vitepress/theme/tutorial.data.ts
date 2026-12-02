import { loadArticles } from '../content'
import type { Article } from '../site'

declare const data: Article[]
export { data }
export default loadArticles('tutorial')
