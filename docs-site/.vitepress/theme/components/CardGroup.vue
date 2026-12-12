<script setup lang="ts">
defineProps<{
  cols?: number | string
}>()
</script>

<template>
  <div class="bs-card-group" :style="{ '--bs-cols': Number(cols) || 2 }">
    <slot />
  </div>
</template>
