import { onMounted, onUnmounted } from "vue";
import { useAppStore } from "../stores/app.js";

export function useSectionObserver() {
  const app = useAppStore();
  let observer;

  onMounted(() => {
    const sections = document.querySelectorAll("header[id], section[id], footer[id]");
    observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) app.setSection(visible.target.id);
    }, { rootMargin: "-20% 0px -55%", threshold: [0.05, 0.2, 0.5] });

    sections.forEach((section) => observer.observe(section));
  });

  onUnmounted(() => observer?.disconnect());
}
