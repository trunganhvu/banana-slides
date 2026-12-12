<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<template>
  <div class="bs-step">
    <div class="bs-step-marker" aria-hidden="true"></div>
    <div class="bs-step-content">
      <h3 class="bs-step-title">{{ title }}</h3>
      <div class="bs-step-body">
        <slot />
      </div>
    </div>
  </div>
</template>
