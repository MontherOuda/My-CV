import { nextTick, onMounted, onUnmounted } from "vue";

export function useMagnetic() {
  const cleanups = [];

  onMounted(async () => {
    await nextTick();
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.querySelectorAll("[data-magnetic]").forEach((element) => {
      const move = (event) => {
        const bounds = element.getBoundingClientRect();
        const x = event.clientX - bounds.left - bounds.width / 2;
        const y = event.clientY - bounds.top - bounds.height / 2;
        element.style.setProperty("--mag-x", `${x * 0.08}px`);
        element.style.setProperty("--mag-y", `${y * 0.08}px`);
      };
      const leave = () => {
        element.style.setProperty("--mag-x", "0px");
        element.style.setProperty("--mag-y", "0px");
      };
      element.addEventListener("pointermove", move);
      element.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        element.removeEventListener("pointermove", move);
        element.removeEventListener("pointerleave", leave);
      });
    });
  });

  onUnmounted(() => cleanups.splice(0).forEach((cleanup) => cleanup()));
}
