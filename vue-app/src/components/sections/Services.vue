<script setup>
import { useI18n } from "vue-i18n";
import { SERVICES } from "../../data/services.js";
import WordReveal from "../WordReveal.vue";

const { t } = useI18n();
</script>

<template>
  <section id="services" class="Services">
    <div class="container">
      <div class="main-heading"><h2><WordReveal :text="t('services.title')" /></h2><p>{{ t("services.intro") }}</p></div>
      <div class="our-services">
        <div v-for="service in SERVICES" :key="service.title" class="srv">
          <i :class="service.icon" aria-hidden="true"></i>
          <p>{{ service.title }}</p>
          <span class="srv-desc">{{ service.description }}</span>
          <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
        </div>
      </div>
    </div>
  </section>
</template>
