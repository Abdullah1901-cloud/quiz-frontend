<script setup>
import Sidebar from "../views/administrator/components/Sidebar.vue";
import Header from "../views/administrator/components/Header.vue";
import { useAuthStore } from "@/stores/auth";
import { useUiStore } from "@/stores/ui";
import { ref, onMounted } from 'vue';
import { useBreakpoints } from '@vueuse/core';
import { useToast } from 'primevue/usetoast';
const auth = useAuthStore();
const ui = useUiStore();
const isCollapsed = ref(true);

// Gunakan breakpoints tailwind dengan vueuse
const breakpoints = useBreakpoints({
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
});

// Deteksi apakah sekarang **mobile** (< md)
const isMobile = breakpoints.smaller('md');

const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value;
};
onMounted(async () => {
  await auth.fetchUserDetails();
});

</script>

<template>
  <Toast />
  <ConfirmDialog></ConfirmDialog>
  <div class="relative flex flex-row bg-gray-950">

    <!-- Sidebar -->
    <div class="fixed md:relative z-50 md:z-0">
      <Sidebar :is-collapsed="isCollapsed" @toggle-sidebar="toggleSidebar" />
    </div>
    <!-- Overlay: hanya tampil jika mobile & sidebar sedang terbuka -->
    <div v-if="!isCollapsed && isMobile" class="fixed inset-0 z-40 bg-black/50 md:hidden" @click="toggleSidebar"></div>

    <!-- Konten utama -->
    <div class="flex flex-col w-full px-4 py-2">
      <Header @toggle-sidebar="toggleSidebar" />
      <router-view />
    </div>
  </div>
</template>
