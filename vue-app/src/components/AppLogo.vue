<script setup>
import { nextTick, onMounted, ref } from "vue";
import logoSvg from "../assets/logo.svg?raw";

defineProps({
  label: { type: String, default: "Monther Owda logo" },
  decorative: { type: Boolean, default: false }
});

const root = ref(null);

onMounted(async () => {
  await nextTick();
  const path = root.value?.querySelector(".logo-path");
  if (!path || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const length = path.getTotalLength?.();
  if (length) root.value.style.setProperty("--logo-length", length);
});
</script>

<template>
  <span ref="root" class="app-logo" :class="{ 'app-logo--decorative': decorative }" :aria-label="decorative ? undefined : label" :aria-hidden="decorative ? 'true' : undefined">
    <span class="app-logo__art" v-html="logoSvg"></span>
    <span class="app-logo__sparks" aria-hidden="true">
      <i></i><i></i><i></i><i></i>
    </span>
  </span>
</template>
