import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPersist from "pinia-plugin-persistedstate";
import PrimeVue from "primevue/config";
import ToastService from "primevue/toastservice";
import Toast from "primevue/toast";
import ConfirmDialog from "primevue/confirmdialog";
import ConfirmationService from "primevue/confirmationservice";
import "primeicons/primeicons.css";
import Avatar from "primevue/avatar";
import Menu from "primevue/menu";
import FloatLabel from "primevue/floatlabel";
import InputText from "primevue/inputtext";
import Popover from 'primevue/popover';
import Aura from "@primeuix/themes/aura";
import "@/assets/styles.scss";
import App from "./views/App.vue";
import Router from "./router";
import axios from "axios";
import { emitUnauthorized, emitForbidden } from "@/utils/emitter";
import { useAuthStore } from "@/stores/auth";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

// Deteksi base URL sesuai hostname
const hostname = window.location.hostname;
let baseURL = "";

if (hostname === "localhost" || hostname === "127.0.0.1") {
  baseURL = "http://localhost:5000";
} else {
  // Gunakan IP LAN dari server kamu (ganti sesuai IP laptop kamu)
  baseURL = "https://quiz-backend-production-a872.up.railway.app";
}

axios.defaults.baseURL = baseURL;
axios.defaults.withCredentials = true;

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPersist);

app.component("font-awesome-icon", FontAwesomeIcon);
app.component('Popover', Popover);
app.use(pinia);
axios.interceptors.response.use(
  (res) => res,
  async (err) => {
    const url = err.config?.url;
    const auth = useAuthStore();

    if (err.response?.status === 401 && !url.includes("/login")) {
      if (auth.user) {
        emitUnauthorized();
      }
    }
    if (err.response?.status === 403 && auth.user) {
      emitForbidden();
    }
    return Promise.reject(err);
  },
);
app.use(PrimeVue, {
  theme: {
    preset: Aura,
    options: {
      darkModeSelector: ".app-dark",
    },
  },
  locale: {
    firstDayOfWeek: 1,
    dayNames: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
    dayNamesShort: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
    dayNamesMin: ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'],
    monthNames: [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ],
    monthNamesShort: [
      'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
      'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ],
    today: 'Hari Ini',
    clear: 'Hapus',
  }
});
app.use(ConfirmationService);
app.component("ConfirmDialog", ConfirmDialog);
app.use(ToastService);
app.component("Toast", Toast);
app.component("Avatar", Avatar);
app.component("Menu", Menu);
app.component("FloatLabel", FloatLabel);
app.component("InputText", InputText);
app.use(Router);
app.mount("#app");
