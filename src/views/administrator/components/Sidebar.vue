<script setup>
import {
  faHouse,
  faUser,
  faUsers,
  faChalkboardTeacher,
  faUserShield,
  faQuestionCircle,
  faChevronRight,
  faDatabase,
  faRankingStar,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { useAuthStore } from "../../../stores/auth";
import router from "../../../router";
import { computed, onMounted, ref } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { useToast } from "primevue/usetoast";
import { useConfirm } from "primevue/useconfirm";
import Logo from "@/assets/images/logoPgri.png";

const confirm = useConfirm();
const props = defineProps({
  isCollapsed: {
    type: Boolean,
    required: true,
  },
});

const auth = useAuthStore();
const route = useRoute();
const isKelolaDataOpen = ref(false);

const toggleKelolaData = () => {
  isKelolaDataOpen.value = !isKelolaDataOpen.value;
};
const toast = useToast();
const name = computed(() => auth.userDetails?.name || "");
const userId = computed(() => auth.userDetails?.user_id || "");

const initials = computed(() => {
  if (!name.value) return "";
  const parts = name.value.trim().split(" ");
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
});

const menuItems = [
  { label: "Dashboard", icon: faHouse, to: "/administrator/dashboard" },
  { label: "Leaderboard", icon: faRankingStar, to: "/administrator/leaderboard" },
  {
    label: "Kelola Data",
    icon: faDatabase,
    children: [
      {
        label: "Kelola Data Siswa",
        icon: faUsers,
        to: "/administrator/kelola-siswa",
      },
      {
        label: "Kelola Data Guru",
        icon: faChalkboardTeacher,
        to: "/administrator/teachers",
      },
      {
        label: "Kelola Data Admin",
        icon: faUserShield,
        to: "/administrator/admins",
      },
      {
        label: "Kelola Data Kuis",
        icon: faQuestionCircle,
        to: "/administrator/quizzes",
      },
    ],
  },
];

const isActive = (path) => route.path.startsWith(path);

// const logout = () => {
//   confirm.require({
//     message: "Anda yakin ingin logout?",
//     header: "Konfirmasi Logout",
//     icon: "pi pi-exclamation-triangle",
//     acceptLabel: "Ya",
//     rejectLabel: "Batal",
//     accept: async () => {
//       await auth.logout();
//       router.push("/");
//       toast.add({
//         severity: "success",
//         summary: "Berhasil",
//         detail: "Logout berhasil",
//         life: 3000,
//       });
//     },
//   });
// };
const logout = () => {
    confirm.require({
        message: 'Do you want to delete this record?',
        header: 'Danger Zone',
        icon: 'pi pi-info-circle',
        rejectLabel: 'Cancel',
        rejectProps: {
            label: 'Cancel',
            severity: 'secondary',
            outlined: true
        },
        acceptProps: {
            label: 'Delete',
            severity: 'danger'
        },
        accept: () => {
            toast.add({ severity: 'info', summary: 'Confirmed', detail: 'Record deleted', life: 3000 });
        },
        reject: () => {
            toast.add({ severity: 'error', summary: 'Rejected', detail: 'You have rejected', life: 3000 });
        }
    });
};
</script>

<template>
  <div :class="[
    'flex min-h-screen flex-col border-r border-slate-700 bg-gradient-to-b from-slate-900 to-slate-800 text-white shadow-2xl transition-all duration-300 ease-in-out',
    props.isCollapsed ? 'w-0 md:w-[4.5rem]' : 'w-72',
  ]">
    <div
    class="transition-opacity duration-300 opacity-100"
    :class="{
      'hidden': props.isCollapsed,
      'block': !props.isCollapsed,
      'md:block': true
    }"
  ><!-- Header -->
    <div class="flex items-center justify-center border-b border-slate-700 p-4 h-20">
      <div class="flex items-center justify-center w-full">
        <div class="">
          <img :src="Logo" alt="Logo" class="h-8 w-auto" />
        </div>
        <div v-if="!props.isCollapsed" class="space-x-3">
          <h1 class="text-white bg-clip-text text-xl font-bold text-transparent">
            Platform Tugas
          </h1>
        </div>        
      </div>
    </div>
    <!-- Navigation Menu -->
    <nav class="flex-1 p-4">
      <ul class="space-y-2">
        <li v-for="(item, index) in menuItems" :key="index">
          <div>
            <RouterLink v-if="!item.children" :to="item.to" :class="[
              'group flex items-center space-x-3 rounded-lg p-3 transition-all duration-200',
              isActive(item.to)
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg'
                : 'hover:translate-x-1 hover:bg-slate-700',
            ]">
              <FontAwesomeIcon :icon="item.icon" size="sm" :class="[
                isActive(item.to)
                  ? 'text-white'
                  : 'text-slate-300 group-hover:text-white',
                'transition-colors duration-200',
              ]" />

              <template v-if="!props.isCollapsed">
                <span :class="[
                  'font-medium',
                  isActive(item.to)
                    ? 'text-white'
                    : 'text-slate-300 group-hover:text-white',
                  'transition-colors duration-200',
                ]">
                  {{ item.label }}
                </span>
              </template>
            </RouterLink>

            <template v-else>
              <div :class="[
                'group flex items-center space-x-3 rounded-lg p-3 transition-all duration-200',
                'hover:bg-slate-700',
                isKelolaDataOpen ? 'bg-slate-700' : ''
              ]" @click="toggleKelolaData" style="cursor: pointer;">
                <FontAwesomeIcon :icon="item.icon" size="sm"
                  class="text-slate-300 transition-colors duration-200 group-hover:text-white" />
                <span v-if="!props.isCollapsed"
                  class="font-medium text-slate-300 transition-colors duration-200 group-hover:text-white">
                  {{ item.label }}
                </span>
                <FontAwesomeIcon :icon="faChevronRight" size="xs"
                  :class="['ml-auto transition-transform', isKelolaDataOpen ? 'rotate-90' : '']" v-if="!props.isCollapsed" />
              </div>
              <ul v-if="!props.isCollapsed && isKelolaDataOpen" class="space-y-1 pl-8">
                <li v-for="(child, cIndex) in item.children" :key="cIndex">
                  <RouterLink :to="child.to" :class="[
                    'flex items-center space-x-2 rounded-md p-2 transition-all duration-200',
                    isActive(child.to)
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 shadow'
                      : 'hover:bg-slate-700',
                  ]">
                    <FontAwesomeIcon :icon="child.icon" size="xs" class="text-slate-300 group-hover:text-white" />
                    <span class="text-xs" :class="isActive(child.to) ? 'text-white' : 'text-slate-300'">
                      {{ child.label }}
                    </span>
                  </RouterLink>
                </li>
              </ul>
            </template>
          </div>
        </li>
      </ul>
    </nav>
  </div>
  </div>
</template>
