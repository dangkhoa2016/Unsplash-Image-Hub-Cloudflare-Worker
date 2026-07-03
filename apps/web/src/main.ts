import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { useToastStore } from '@/stores/toast';
import App from './App.vue';
import { router } from './router';
import { i18n } from './i18n';
import './style.css';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(router);
app.use(i18n);
app.use(VueQueryPlugin);

app.config.errorHandler = (err, _instance, info) => {
  console.error('[GlobalErrorHandler]', err, info);
  const toast = useToastStore();
  const message = err instanceof Error ? err.message : 'Something went wrong.';
  toast.error(message);
};

app.mount('#app');
