<script setup>
import { onMounted, ref } from "vue";
import AppLogo from "./AppLogo.vue";

const visible = ref(false);

onMounted(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seen = sessionStorage.getItem("cv-intro-seen");
  if (seen || reducedMotion) return;

  visible.value = true;
  window.setTimeout(() => {
    visible.value = false;
    sessionStorage.setItem("cv-intro-seen", "1");
  }, 1700);
});
</script>

<template>
  <Transition name="site-preloader">
    <div v-if="visible" class="site-preloader" role="status" aria-label="Loading portfolio">
      <AppLogo class="app-logo--preloader" />
      <span class="site-preloader__line" aria-hidden="true"><span></span></span>
    </div>
  </Transition>
</template>
