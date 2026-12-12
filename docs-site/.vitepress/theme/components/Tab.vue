<script setup lang="ts">
import { inject, onBeforeMount, computed, type Ref } from 'vue'

const props = defineProps<{
  title: string
}>()

const tabsCtx = inject<{
  registerTab: (t: string) => void
  activeTitle: Ref<string>
} | null>('bsTabs', null)

if (tabsCtx) {
  tabsCtx.registerTab(props.title)
}

onBeforeMount(() => {
  tabsCtx?.registerTab(props.title)
})

const isActive = computed(() => !tabsCtx || tabsCtx.activeTitle.value === props.title)
</script>

<template>
  <div v-show="isActive" class="bs-tab-panel" role="tabpanel">
    <slot />
  </div>
</template>
