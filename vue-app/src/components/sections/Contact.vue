<script setup>
import { useI18n } from "vue-i18n";
import AppLogo from "../AppLogo.vue";
import WordReveal from "../WordReveal.vue";

const { t } = useI18n();
const phone = "+970 568 826 030";
</script>

<template>
  <footer id="contact">
    <div class="container">
      <div class="call-us">
        <div class="contact">
          <span class="contact-badge">{{ t("contact.badge") }}</span>
          <h2><WordReveal :text="t('contact.title')" /></h2>
          <p>{{ t("contact.copy") }}</p>
          <div class="contact-actions">
            <a href="https://wa.me/970568826030" target="_blank" rel="noopener noreferrer" class="btn-primary btn-whatsapp" data-magnetic><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> {{ t("contact.whatsapp") }}</a>
            <a href="mailto:monmohoda44@gmail.com" class="btn-secondary" data-magnetic><i class="fa-solid fa-envelope" aria-hidden="true"></i> {{ t("contact.email") }}</a>
          </div>
        </div>
        <div class="info-items">
          <a class="info-item" href="https://wa.me/970568826030" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i><div class="info-text"><span class="info-label">WhatsApp</span><span class="info-value">{{ phone }}</span></div></a>
          <a class="info-item" href="tel:+970568826030"><i class="fa-solid fa-phone" aria-hidden="true"></i><div class="info-text"><span class="info-label">Phone</span><span class="info-value">{{ phone }}</span></div></a>
          <a class="info-item" href="mailto:monmohoda44@gmail.com"><i class="fa-solid fa-envelope" aria-hidden="true"></i><div class="info-text"><span class="info-label">Email</span><span class="info-value">monmohoda44@gmail.com</span></div></a>
          <div class="info-item info-item--static"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><div class="info-text"><span class="info-label">Location</span><span class="info-value">{{ t("contact.location") }}</span></div></div>
        </div>
      </div>
      <div class="footer-bottom">
        <p>&copy; 2026 Monther Owda. All Rights Reserved.</p>
        <AppLogo class="app-logo--footer" />
        <div class="social-links">
          <a href="https://wa.me/970568826030" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i></a>
          <a href="https://www.facebook.com/monther.mohammed.2025?locale=ar_AR" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i class="fa-brands fa-facebook-f" aria-hidden="true"></i></a>
          <a href="https://www.linkedin.com/in/monther-owda/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><i class="fa-brands fa-linkedin-in" aria-hidden="true"></i></a>
          <a href="https://github.com/MontherOuda" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><i class="fa-brands fa-github" aria-hidden="true"></i></a>
        </div>
      </div>
    </div>
  </footer>
</template>
