<script setup>
import { useAppStore } from "../stores/app.js";

const app = useAppStore();
</script>

<template>
  <div class="scroll-progress" aria-hidden="true" :style="{ transform: `scaleX(${app.scrollProgress})` }"></div>
</template>
