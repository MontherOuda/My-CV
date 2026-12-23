<script setup>
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { PROJECTS } from "../../data/projects.js";
import { useGSAP } from "../../composables/useGSAP.js";
import WordReveal from "../WordReveal.vue";

const { t } = useI18n();
const { gsap, ScrollTrigger } = useGSAP();
const container = ref(null);
const sphereViewport = ref(null);
const sphereTrack = ref(null);
const activeProjectIndex = ref(0);
const isSphereMode = ref(false);

let context;
let scrollTriggerInstance = null;
let refreshTimer;
let currentProgress = 0;

function shouldUseSphere() {
  return (
    window.innerWidth > 991 &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function layoutSphereCards(progress) {
  const track = sphereTrack.value;
  if (!track) return;

  const cards = Array.from(track.querySelectorAll(".box"));
  const count = cards.length;
  if (!count) return;

  const clamped = Math.max(0, Math.min(1, progress));
  const virtualIndex = clamped * (count - 1);
  const activeIdx = Math.round(virtualIndex);
  activeProjectIndex.value = activeIdx;

  const isRTL = document.documentElement.dir === "rtl";
  const dir = isRTL ? -1 : 1;

  const viewportWidth = sphereViewport.value?.clientWidth || 1100;
  const radius = Math.min(820, Math.max(540, viewportWidth * 0.72));
  const angleStepDeg = 42;
  const angleStepRad = (angleStepDeg * Math.PI) / 180;

  cards.forEach((card, i) => {
    const delta = (i - virtualIndex) * dir;
    const absDelta = Math.abs(delta);
    const theta = delta * angleStepRad;

    const x = Math.sin(theta) * radius;
    const z = (Math.cos(theta) - 1) * radius * 0.88;
    const y = (1 - Math.cos(theta)) * 46;
    const rotY = -delta * angleStepDeg;
    const rotX = Math.sin(Math.min(Math.PI, absDelta * 0.75)) * -6;
    const rotZ = Math.sin(theta) * 2.5;

    const cosVal = Math.max(-1, Math.cos(theta));
    const scale = 0.72 + Math.max(0, cosVal) * 0.28;
    const opacity = absDelta > 2.35 ? 0 : Math.max(0, 1 - Math.pow(absDelta / 2.35, 1.8));
    const zIndex = Math.round(100 - absDelta * 25);

    card.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    card.style.opacity = opacity.toFixed(3);
    card.style.zIndex = String(zIndex);
    card.style.pointerEvents = absDelta < 1.15 ? "auto" : "none";
    card.classList.toggle("is-center-card", i === activeIdx);
  });
}

function resetCardsForGrid() {
  const track = sphereTrack.value;
  if (!track) return;
  track.querySelectorAll(".box").forEach((card) => {
    card.style.transform = "";
    card.style.opacity = "";
    card.style.zIndex = "";
    card.style.pointerEvents = "";
    card.classList.remove("is-center-card");
  });
}

function scrollToProject(index) {
  const count = PROJECTS.length;
  if (!scrollTriggerInstance || count < 2) {
    activeProjectIndex.value = index;
    return;
  }
  const st = scrollTriggerInstance;
  const targetScroll = st.start + (st.end - st.start) * (index / (count - 1));
  window.scrollTo({ top: targetScroll, behavior: "smooth" });
}

function stepProject(delta) {
  const next = Math.max(0, Math.min(PROJECTS.length - 1, activeProjectIndex.value + delta));
  scrollToProject(next);
}

function setupSphereWork() {
  context?.revert();
  context = null;
  scrollTriggerInstance = null;

  const enable = shouldUseSphere();
  isSphereMode.value = enable;

  if (!enable || !sphereViewport.value || !sphereTrack.value) {
    resetCardsForGrid();
    return;
  }

  currentProgress = activeProjectIndex.value / Math.max(1, PROJECTS.length - 1);
  layoutSphereCards(currentProgress);

  context = gsap.context(() => {
    const proxy = { p: 0 };
    const count = PROJECTS.length;
    const tween = gsap.to(proxy, {
      p: 1,
      ease: "none",
      onUpdate: () => {
        currentProgress = proxy.p;
        layoutSphereCards(proxy.p);
      },
      scrollTrigger: {
        trigger: sphereViewport.value,
        start: "top 92px",
        end: () => `+=${Math.max(1400, (count - 1) * 420)}`,
        scrub: 0.75,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        fastScrollEnd: true,
        snap: count > 1 ? {
          snapTo: 1 / (count - 1),
          delay: 0.06,
          duration: { min: 0.18, max: 0.38 },
          ease: "power2.out"
        } : false
      }
    });
    scrollTriggerInstance = tween.scrollTrigger;
  }, container.value);

  nextTick(() => ScrollTrigger.refresh());
}

function openProject(project) {
  window.open(project.demo, "_blank", "noopener,noreferrer");
}

function handleCardClick(event, project, index) {
  if (isSphereMode.value && index !== activeProjectIndex.value) {
    event.preventDefault();
    scrollToProject(index);
    return;
  }
  openProject(project);
}

function scheduleRefresh() {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    setupSphereWork();
    ScrollTrigger.refresh();
  }, 180);
}

onMounted(async () => {
  await nextTick();
  setupSphereWork();
  window.addEventListener("resize", scheduleRefresh, { passive: true });
});

onUnmounted(() => {
  window.clearTimeout(refreshTimer);
  window.removeEventListener("resize", scheduleRefresh);
  context?.revert();
});
</script>

<template>
  <section id="portfolio" ref="container" class="our-portfolio work-section">
    <div class="container">
      <div class="main-heading">
        <h2><WordReveal :text="t('work.title')" /></h2>
        <p>{{ t("work.intro") }}</p>
      </div>

      <div class="portfolio">
        <div class="work-gallery-meta" aria-live="polite">
          <span>{{ t("work.selectedWork") }}</span>
          <strong>{{ String(activeProjectIndex + 1).padStart(2, "0") }} / {{ String(PROJECTS.length).padStart(2, "0") }}</strong>
        </div>

        <div
          ref="sphereViewport"
          class="sphere-work"
          :class="{ 'is-sphere': isSphereMode }"
          aria-label="Selected work 3D spherical gallery"
        >
          <div class="sphere-work__globe" aria-hidden="true">
            <span class="sphere-work__ring sphere-work__ring--1"></span>
            <span class="sphere-work__ring sphere-work__ring--2"></span>
            <span class="sphere-work__ring sphere-work__ring--3"></span>
          </div>

          <div ref="sphereTrack" class="proto-img sphere-work__track" id="portfolio-grid">
            <div
              v-for="(project, index) in PROJECTS"
              :key="project.id"
              class="box"
              @click="handleCardClick($event, project, index)"
            >
              <img :src="project.image" :alt="project.alt" loading="lazy" />
              <a
                class="project-trigger"
                :href="project.demo"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`${t('work.visitSite')}: ${project.title}`"
                @click.stop
              >
                <span>{{ project.shortTitle || project.title }}</span>
                <small>{{ t("work.visitSite") }}</small>
              </a>
            </div>
          </div>

          <div v-if="isSphereMode" class="sphere-work__controls">
            <button
              type="button"
              class="sphere-work__arrow"
              :disabled="activeProjectIndex === 0"
              aria-label="Previous project"
              @click="stepProject(-1)"
            >
              <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
            </button>

            <div class="sphere-work__dots" role="tablist" aria-label="Projects">
              <button
                v-for="(project, index) in PROJECTS"
                :key="project.id"
                type="button"
                role="tab"
                :aria-selected="activeProjectIndex === index"
                :aria-label="project.title"
                :class="{ active: activeProjectIndex === index }"
                @click="scrollToProject(index)"
              ></button>
            </div>

            <button
              type="button"
              class="sphere-work__arrow"
              :disabled="activeProjectIndex === PROJECTS.length - 1"
              aria-label="Next project"
              @click="stepProject(1)"
            >
              <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <p v-if="isSphereMode" class="sphere-work__hint" aria-hidden="true">
          <i class="fa-solid fa-globe"></i> Scroll to rotate the showcase
        </p>
      </div>
    </div>

  </section>
</template>
