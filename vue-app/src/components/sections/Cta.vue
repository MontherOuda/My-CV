<script setup>
import { useI18n } from "vue-i18n";
import WordReveal from "../WordReveal.vue";

const { t } = useI18n();
</script>

<template>
  <section class="freelancing" aria-labelledby="cta-title">
    <div class="freelance-content">
      <p>{{ t("cta.question") }}</p>
      <h3 id="cta-title"><WordReveal :text="t('cta.title')" /></h3>
      <a href="#contact" class="btn-primary" data-magnetic>{{ t("cta.button") }}</a>
    </div>
  </section>
</template>
