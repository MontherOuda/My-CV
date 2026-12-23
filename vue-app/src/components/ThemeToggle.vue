<script setup>
import { useAppStore } from "../stores/app.js";

const app = useAppStore();
</script>

<template>
  <button id="theme-toggle" type="button" :aria-label="$t('common.toggleTheme')" @click="app.toggleTheme()">
    <i :class="app.isLight ? 'fa-solid fa-sun' : 'fa-solid fa-moon'" aria-hidden="true"></i>
  </button>
</template>
