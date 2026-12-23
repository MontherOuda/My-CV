<script setup>
import { onBeforeUnmount, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({ project: { type: Object, default: null } });
const emit = defineEmits(["close"]);
const { t } = useI18n();
let lastFocused;

function close() {
  emit("close");
  lastFocused?.focus?.();
}

function onKeydown(event) {
  if (event.key === "Escape") close();
}

watch(() => props.project, (project) => {
  if (project) lastFocused = document.activeElement;
}, { immediate: true });

onMounted(() => document.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => document.removeEventListener("keydown", onKeydown));
</script>

<template>
  <div v-if="project" class="project-modal is-open" aria-hidden="false">
    <div class="project-modal__backdrop" aria-hidden="true" @click="close"></div>
    <article class="project-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button class="project-modal__close" type="button" :aria-label="t('work.modal.close')" @click="close">
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>
      <img :src="project.image" :alt="project.alt" />
      <div class="project-modal__content">
        <span class="project-modal__type">{{ project.type }}</span>
        <h3 id="modal-title">{{ project.title }}</h3>
        <p>{{ project.description }}</p>
        <div class="project-modal__meta"><strong>{{ t("work.modal.stack") }}</strong><span>{{ project.tech }}</span></div>
        <div class="project-modal__actions">
          <a class="btn-primary" :class="{ 'is-disabled': project.demo === '#' }" :href="project.demo" target="_blank" rel="noopener">{{ project.demo === "#" ? t("work.modal.demoSoon") : t("work.modal.demo") }}</a>
          <a class="btn-secondary" :href="project.github" target="_blank" rel="noopener">{{ t("work.modal.github") }}</a>
        </div>
      </div>
    </article>
  </div>
</template>
