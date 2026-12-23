<script setup>
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { useGSAP } from "../composables/useGSAP.js";

const props = defineProps({ text: { type: String, required: true } });
const root = ref(null);
const { gsap, ScrollTrigger } = useGSAP();
let context;

onMounted(async () => {
  await nextTick();
  if (!root.value) return;

  const words = root.value.querySelectorAll(".word-reveal__word");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  context = gsap.context(() => {
    if (reducedMotion) {
      gsap.set(words, { y: 0, opacity: 1 });
      return;
    }

    gsap.set(words, { y: 18, opacity: 0 });
    ScrollTrigger.create({
      trigger: root.value,
      start: "top 84%",
      once: true,
      onEnter: () => gsap.to(words, {
        y: 0,
        opacity: 1,
        duration: 0.68,
        stagger: 0.055,
        ease: "power3.out"
      })
    });
  }, root.value);

  nextTick(() => ScrollTrigger.refresh());
});

onUnmounted(() => context?.revert());
</script>

<template>
  <span ref="root" class="word-reveal" :aria-label="props.text">
    <span v-for="(word, index) in props.text.trim().split(/\s+/u)" :key="`${word}-${index}`" class="word-reveal__word" aria-hidden="true">{{ word }}<span v-if="index < props.text.trim().split(/\s+/u).length - 1">&nbsp;</span></span>
  </span>
</template>
