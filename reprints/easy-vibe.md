---
title: Easy-Vibe 分词演示
description: 输入一段文字，看看它如何从分词一步步变成矩阵。
---

<script setup>
import TokenizerToMatrix from './TokenizerToMatrix.vue'
</script>

# Easy-Vibe 分词演示

此演示改编自 Datawhale 与社区贡献者的 Easy-Vibe 教程。站内版本调整了中文界面和移动端样式，示例中的编号和向量用于解释数据结构。

[原文《大语言模型的工作原理》](https://datawhalechina.github.io/easy-vibe/zh-cn/appendix/8-artificial-intelligence/llm-principles.html)　[原版组件](https://github.com/datawhalechina/easy-vibe/blob/main/docs/.vitepress/theme/components/appendix/llm-intro/TokenizerToMatrix.vue)　[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

## 从文字到矩阵

输入一段文字，再点击「下一步」，就能分别查看切分、编号、向量和矩阵。

<TokenizerToMatrix />

[返回转载](/reprints/)
