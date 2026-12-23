import { createApp } from "vue";
import { createPinia } from "pinia";
import { createI18n } from "vue-i18n";
import App from "./App.vue";
import { messages } from "./data/messages.js";
import "./styles/legacy.css";
import "./styles/app.css";

const i18n = createI18n({
  legacy: false,
  locale: "en",
  fallbackLocale: "en",
  messages
});

createApp(App)
  .use(createPinia())
  .use(i18n)
  .mount("#app");
