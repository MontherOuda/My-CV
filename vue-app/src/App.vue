<script setup>
import { computed, onMounted, onUnmounted, watch } from "vue";
import { useAppStore } from "./stores/app.js";
import { useSectionObserver } from "./composables/useSectionObserver.js";
import AppHeader from "./components/AppHeader.vue";
import CustomCursor from "./components/CustomCursor.vue";
import SceneCanvas from "./components/SceneCanvas.vue";
import ScrollProgress from "./components/ScrollProgress.vue";
import Preloader from "./components/Preloader.vue";
import Hero from "./components/sections/Hero.vue";
import About from "./components/sections/About.vue";
import Services from "./components/sections/Services.vue";
import LogoShowcase3D from "./components/sections/LogoShowcase3D.vue";
import Work from "./components/sections/Work.vue";
import Cta from "./components/sections/Cta.vue";
import Contact from "./components/sections/Contact.vue";
import { useMagnetic } from "./composables/useMagnetic.js";

const app = useAppStore();
const isLight = computed(() => app.isLight);

function updateScrollState() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  app.setScrollProgress(max > 0 ? window.scrollY / max : 0);
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

watch(isLight, (light) => {
  document.body.classList.toggle("light-mode", light);
});

useSectionObserver();
useMagnetic();

onMounted(() => {
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
  document.body.classList.toggle("light-mode", app.isLight);
  updateScrollState();
  window.addEventListener("scroll", updateScrollState, { passive: true });
  window.addEventListener("resize", updateScrollState, { passive: true });
});

onUnmounted(() => {
  window.removeEventListener("scroll", updateScrollState);
  window.removeEventListener("resize", updateScrollState);
});
</script>

<template>
  <Preloader />
  <ScrollProgress />
  <CustomCursor />
  <SceneCanvas />
  <AppHeader />
  <main>
    <Hero />
    <About />
    <Services />
    <LogoShowcase3D />
    <Work />
    <Cta />
  </main>
  <Contact />
  <button id="backToTop" type="button" :class="{ 'is-visible': app.scrollProgress > 0.16 }" :aria-label="$t('common.backToTop')" @click="scrollToTop"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>
</template>
