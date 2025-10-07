<template>
  <transition name="fade">
    <div v-if="ui.loading"
      class=" fixed inset-0 loading-overlay z-50 flex items-center justify-center bg-black bg-opacity-40 backdrop-blur-sm">
      <div class="flex flex-col items-center">
        <svg class="animate-spin h-12 w-12 text-blue-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none"
          viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
        <span class="text-lg font-semibold text-white drop-shadow">Tunggu sebentar...</span>
      </div>
    </div>
  </transition>
  <div :class="ui.loading ? 'pointer-events-none filter blur-sm select-none' : ''">
    <Toast position="top-right" />
    <ConfirmDialog class="mx-2"/>
    <router-view />
  </div>
</template>

<script setup>
import ConfirmDialog from "primevue/confirmdialog";
import Toast from "primevue/toast";
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from "@/stores/auth";
import { useUiStore } from "@/stores/ui";
import { onMounted, onBeforeUnmount } from 'vue';
import { onUnauthorized, onForbidden } from "@/utils/emitter";
import { useRouter } from "vue-router";

const router = useRouter();
const toast = useToast();
const auth = useAuthStore();
const ui = useUiStore();
onMounted(async () => {
  if (auth.user) {
    try {
      await auth.fetchUser();
    } catch (error) {
      console.error("Error fetching user:", error);
      toast.add({
        severity: "error",
        summary: "Gagal Memuat Data",
        detail: error.message || "Terjadi kesalahan saat memuat data pengguna",
        life: 4000,
      });
      await auth.logout();
      router.push("/login");
    }
    onUnauthorized(async () => {
      console.log("🔥 unauthorized handler aktif");
      toast.add({
        severity: "warn",
        summary: "Session Berakhir",
        detail: "Silakan login ulang",
        life: 4000,
      });
      await auth.logout();
      router.push("/login");
    });
    onForbidden(async () => {
      console.log("🔥 forbidden handler aktif");
      toast.add({
        severity: "error",
        summary: "Akun Di-nonaktifkan",
        detail: "Silakan hubungi administrator",
        life: 4000,
      });
      await auth.logout();
      router.push("/login");
    });
  }
});
</script>
<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
.loading-overlay {
  z-index: 2000 !important;
}
</style>