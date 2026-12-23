<script setup>
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import WordReveal from "../WordReveal.vue";
import { useGSAP } from "../../composables/useGSAP.js";

const { t } = useI18n();
const { gsap, ScrollTrigger } = useGSAP();
const container = ref(null);
let context;
const skills = [
  ["about.skills.html", "90%"],
  ["about.skills.bootstrap", "85%"],
  ["about.skills.javascript", "80%"],
  ["about.skills.vue", "80%"],
  ["about.skills.laravel", "70%"]
];

onMounted(async () => {
  await nextTick();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  context = gsap.context(() => {
    const bars = container.value?.querySelectorAll(".prog span") || [];
    gsap.set(bars, { transformOrigin: "left center", scaleX: reducedMotion ? 1 : 0 });
    const fillBars = () => gsap.to(bars, {
      scaleX: 1,
      duration: reducedMotion ? 0 : 0.9,
      stagger: 0.08,
      ease: "power3.out"
    });
    if (reducedMotion) fillBars();
    else ScrollTrigger.create({ trigger: container.value, start: "top 72%", once: true, onEnter: fillBars });
  }, container.value);
  nextTick(() => ScrollTrigger.refresh());
});

onUnmounted(() => context?.revert());
</script>

<template>
  <section id="about" ref="container" class="skills">
    <div class="container">
      <img src="/img/shutterstock_2.jpg" :alt="t('common.workspace')" loading="lazy" />
      <div class="text">
        <h3><WordReveal :text="t('about.title')" /><br /><span><WordReveal :text="t('about.titleAccent')" /></span></h3>
        <p>{{ t("about.copy") }}</p>
        <div class="skill">
          <div v-for="([label, progress]) in skills" :key="label" class="prog-holder">
            <h4>{{ t(label) }}</h4>
            <div class="prog"><span :style="{ width: progress }" :data-progress="progress"></span></div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
