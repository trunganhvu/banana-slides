<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'

const props = defineProps<{
  title: string
  href?: string
  icon?: string
}>()

const iconMap: Record<string, string> = {
  rocket: '🚀',
  cloud: '☁️',
  key: '🔑',
  plus: '✨',
  list: '📋',
  pencil: '✏️',
  image: '🖼️',
  paperclip: '📎',
  download: '⬇️',
  'scale-balanced': '⚖️',
  desktop: '💻',
  terminal: '⌨️',
  book: '📖',
  palette: '🎨',
}

const resolvedHref = computed(() => {
  if (!props.href) return undefined
  if (/^https?:\/\//.test(props.href)) return props.href
  return withBase(props.href)
})

const isExternal = computed(() => !!props.href && /^https?:\/\//.test(props.href))
const badgeIcon = computed(() => (props.icon ? iconMap[props.icon] || '📄' : '📄'))
</script>

<template>
  <component
    :is="resolvedHref ? 'a' : 'div'"
    :href="resolvedHref"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
    class="bs-card"
  >
    <div class="bs-card-head">
      <span v-if="icon" class="bs-card-icon" aria-hidden="true">{{ badgeIcon }}</span>
      <span class="bs-card-title">{{ title }}</span>
      <span v-if="resolvedHref" class="bs-card-arrow" aria-hidden="true">→</span>
    </div>
    <div class="bs-card-body">
      <slot />
    </div>
  </component>
</template>
