<script setup>
import { ref } from "vue";
import { library } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faBars, faXmark } from "@fortawesome/free-solid-svg-icons";
import logoPgri from '@/assets/images/logoPgri.png'
library.add(faBars, faXmark);
const isOpen = ref(false);
function toggleDropdown() {
  isOpen.value = !isOpen.value;
}
</script>
<template>
  <!-- Header Section -->
  <header class="sticky top-0 z-50 bg-gray-900">
    <nav class="flex w-full items-center justify-between px-4 py-3 text-white md:px-8 md:py-4">
      <a href="#">
        <img :src="logoPgri" alt="Logo" class="h-12 w-auto md:h-16" />
      </a>

      <!-- Desktop Menu -->
      <ul class="hidden md:flex gap-4 lg:gap-6 text-base lg:text-lg">
        <li><a href="#hero" class="hover:text-gray-400">Beranda</a></li>
        <li><a href="#panduan" class="hover:text-gray-400">Panduan</a></li>
        <li><a href="#FAQ" class="hover:text-gray-400">FAQ</a></li>
        <li><a href="#about" class="hover:text-gray-400">Tentang</a></li>
        <li><a href="#contact" class="hover:text-gray-400">Kontak</a></li>
      </ul>

      <!-- Tombol Masuk Desktop -->
      <router-link to="/login"
        class="hidden md:inline-block rounded-lg border px-4 py-1 text-sm lg:text-base hover:bg-red-500 hover:text-white">
        Masuk
      </router-link>

      <!-- Toggle Menu Mobile -->
      <button class="md:hidden" @click="toggleDropdown">
        <FontAwesomeIcon :icon="isOpen ? 'fa-xmark' : 'fa-bars'" class="text-2xl" />
      </button>

      <!-- Mobile Menu -->
      <ul v-if="isOpen"
        class="absolute left-0 right-0 top-16 z-50 rounded-b-md bg-gray-900 px-4 py-3 text-center text-base shadow-lg md:hidden">
        <li class="py-2"><a href="#hero" class="block hover:text-gray-400">Beranda</a></li>
        <li class="py-2"><a href="#panduan" class="block hover:text-gray-400">Panduan</a></li>
        <li class="py-2"><a href="#FAQ" class="block hover:text-gray-400">FAQ</a></li>
        <li class="py-2"><a href="#about" class="block hover:text-gray-400">Tentang</a></li>
        <li class="py-2"><a href="#contact" class="block hover:text-gray-400">Kontak</a></li>
        <li class="py-2">
          <router-link to="/login"
            class="inline-block rounded-md border px-4 py-2 text-white bg-red-600 hover:bg-red-500">
            Masuk
          </router-link>
        </li>
      </ul>
    </nav>
  </header>
</template>
