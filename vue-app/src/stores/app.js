import { computed, ref } from "vue";
import { defineStore } from "pinia";

export const useAppStore = defineStore("app", () => {
  const currentSection = ref("home");
  const scrollProgress = ref(0);
  const language = ref("en");
  const theme = ref(localStorage.getItem("cv-theme") === "light" ? "light" : "dark");
  const isLight = computed(() => theme.value === "light");

  function setSection(section) {
    currentSection.value = section;
  }

  function setScrollProgress(progress) {
    scrollProgress.value = Math.min(1, Math.max(0, progress));
  }

  function toggleTheme() {
    theme.value = isLight.value ? "dark" : "light";
    localStorage.setItem("cv-theme", theme.value);
  }

  return { currentSection, scrollProgress, language, theme, isLight, setSection, setScrollProgress, toggleTheme };
});
