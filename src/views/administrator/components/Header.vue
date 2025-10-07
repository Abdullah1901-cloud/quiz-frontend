<template>
  <div class="w-full bg-slate-800 p-4 flex justify-between rounded-md">
    <button @click="emit('toggle-sidebar')" class="rounded-lg p-2 transition-colors duration-200 hover:bg-slate-700 text-slate-300">
      <FontAwesomeIcon :icon="faBars" />
    </button>
    <div class="flex items-center gap-4">
      <p class="text-white max-md:hidden">Hai, {{ name }}</p>
      <div class="border-slate-600 border-2 rounded-full bg-slate-800">
        <img :src="profile" alt="profile" class="rounded-full  w-10 h-10 object-cover">
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faBars } from "@fortawesome/free-solid-svg-icons";
import { useAuthStore } from "../../../stores/auth";
import profile from "@/assets/images/logoPgri.png";
const auth = useAuthStore();
const emit = defineEmits(["toggle-sidebar"]);
const name = computed(() => auth.userDetails?.name || "");
const userId = computed(() => auth.userDetails?.user_id || "");
</script>
