<script setup>
import { ref, watch } from "vue";
import { useAppStore } from "../stores/app.js";

const app = useAppStore();
const visible = ref(false);
let timer;

watch(() => app.currentSection, (section, previous) => {
  if (!previous || section === previous || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  visible.value = true;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { visible.value = false; }, 360);
});
</script>

<template>
  <Transition name="section-wipe">
    <div v-if="visible" class="section-wipe" aria-hidden="true"><span></span></div>
  </Transition>
</template>
