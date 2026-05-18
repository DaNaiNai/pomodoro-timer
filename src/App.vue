<template>
  <div class="app-container" @mouseenter="hover = true" @mouseleave="hover = false">
    <Timer />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Timer from './components/Timer.vue'

const hover = ref(false)
</script>

<style scoped>
.app-container {
  width: 320px;
  height: 240px;
  border-radius: 20px;
  overflow: hidden;
  -webkit-app-region: drag;
}
</style>
