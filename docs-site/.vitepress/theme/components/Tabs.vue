<script setup lang="ts">
import { provide, ref } from 'vue'

const titles = ref<string[]>([])
const activeTitle = ref<string>('')

function registerTab(title: string) {
  if (!titles.value.includes(title)) {
    titles.value.push(title)
    if (!activeTitle.value) {
      activeTitle.value = title
    }
  }
}

provide('bsTabs', {
  registerTab,
  activeTitle,
})
</script>

<template>
  <div class="bs-tabs">
    <div class="bs-tabs-bar" role="tablist">
      <button
        v-for="title in titles"
        :key="title"
        type="button"
        role="tab"
        :aria-selected="activeTitle === title"
        class="bs-tab-btn"
        :class="{ active: activeTitle === title }"
        @click="activeTitle = title"
      >
        {{ title }}
      </button>
    </div>
    <div class="bs-tabs-panels">
      <slot />
    </div>
  </div>
</template>
