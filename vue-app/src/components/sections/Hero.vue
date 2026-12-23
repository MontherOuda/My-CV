<script setup>
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import WordReveal from "../WordReveal.vue";
import { useGSAP } from "../../composables/useGSAP.js";

const { t } = useI18n();
const { gsap, ScrollTrigger } = useGSAP();
const container = ref(null);
let context;

onMounted(async () => {
  await nextTick();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  context = gsap.context(() => {
    const counters = container.value?.querySelectorAll("[data-counter]") || [];
    const animateCounters = () => counters.forEach((element) => {
      const target = Number(element.dataset.counter || 0);
      const proxy = { value: 0 };
      gsap.to(proxy, {
        value: target,
        duration: reducedMotion ? 0 : 1.15,
        ease: "power2.out",
        snap: { value: 1 },
        onUpdate: () => { element.textContent = String(Math.round(proxy.value)); }
      });
    });

    if (reducedMotion) animateCounters();
    else ScrollTrigger.create({ trigger: container.value, start: "top 70%", once: true, onEnter: animateCounters });
  }, container.value);
  nextTick(() => ScrollTrigger.refresh());
});

onUnmounted(() => context?.revert());
</script>

<template>
  <header id="home" ref="container">
    <div class="me">
      <div class="container">
        <div class="text">
          <p class="greeting-badge">{{ t("hero.greeting") }}</p>
          <h1><WordReveal :text="t('hero.name')" /></h1>
          <p class="role-subtitle">{{ t("hero.role") }}</p>
          <div class="d-btn">
            <a href="#contact" class="btn-primary" data-magnetic>{{ t("hero.contact") }}</a>
            <a href="#portfolio" class="my-work btn-secondary" data-magnetic>{{ t("hero.projects") }}</a>
          </div>
          <a class="scroll-cue" href="#about" :aria-label="t('hero.scroll')">
            <span class="scroll-cue__icon" aria-hidden="true"><i class="fa-solid fa-arrow-down"></i></span>
            <span>{{ t("hero.scroll") }}</span>
          </a>
          <div class="stats-row">
            <div class="stat"><span class="stat-number"><span data-counter="3">0</span>+</span><span class="stat-label">{{ t("hero.stats.experience") }}</span></div>
            <div class="stat"><span class="stat-number"><span data-counter="20">0</span>+</span><span class="stat-label">{{ t("hero.stats.projects") }}</span></div>
            <div class="stat"><span class="stat-number"><span data-counter="15">0</span>+</span><span class="stat-label">{{ t("hero.stats.clients") }}</span></div>
          </div>
        </div>
        <div class="man-img">
          <div class="img-wrapper"><img src="/img/me2.jpg" :alt="t('common.profilePhoto')" /></div>
        </div>
      </div>
    </div>
  </header>
</template>
