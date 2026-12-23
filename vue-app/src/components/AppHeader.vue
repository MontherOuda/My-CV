<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useAppStore } from "../stores/app.js";
import ThemeToggle from "./ThemeToggle.vue";
import AppLogo from "./AppLogo.vue";

const { t } = useI18n();
const app = useAppStore();
const menuOpen = ref(false);
const isScrolled = ref(false);
const links = [
  ["home", "nav.home"],
  ["about", "nav.about"],
  ["services", "nav.services"],
  ["portfolio", "nav.work"],
  ["contact", "nav.contact"]
];

function closeMenu() {
  menuOpen.value = false;
}

function updateHeader() {
  isScrolled.value = window.scrollY > 20;
}

onMounted(() => {
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
});

onUnmounted(() => window.removeEventListener("scroll", updateHeader));
</script>

<template>
  <nav class="site-navbar" :class="{ scrolled: isScrolled }" aria-label="Primary navigation">
    <a href="#home" class="logo brand-lockup" aria-label="Monther Owda home" @click="closeMenu">
      <AppLogo class="app-logo--header" />
    </a>

    <ul id="primary-navigation" class="nav-links" :class="{ 'mobile-active': menuOpen }">
      <li v-for="[id, label] in links" :key="id" :class="{ active: app.currentSection === id }">
        <a :href="`#${id}`" @click="closeMenu">{{ t(label) }}</a>
      </li>
    </ul>

    <div class="nav-actions">
      <a class="nav-cta" href="#contact" data-magnetic @click="closeMenu">{{ t("nav.hire") }}</a>
      <ThemeToggle />
      <button class="toggle" type="button" :aria-label="t('common.toggleNavigation')" :aria-expanded="menuOpen" aria-controls="primary-navigation" @click="menuOpen = !menuOpen">
        <span class="bars"></span><span class="bars"></span><span class="bars"></span>
      </button>
    </div>
  </nav>
</template>
