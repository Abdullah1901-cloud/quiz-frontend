<template>
  <section id="hero" class="bg-gray-900">
    <div class="container mx-auto flex h-screen py-20 text-center text-white">
      <div class="mx-auto w-3/4 md:w-2/4">
        <h3 class="mb-5 py-10 text-white text-center text-3xl font-bold md:text-5xl">
          Selamat datang di Platform Tugas SMP PGRI 8 Kota Bogor
        </h3>
        <p class="mb-5 text-gray-500">
          Selesaikan Tugas. Naik Level. Menangkan Hari!
        </p>
        <router-link
          to="/login"
          class="button rounded-xl border-2 px-10 py-2 hover:border-none hover:bg-red-500"
        >
          Jelajahi Sekarang
        </router-link>
      </div>
    </div>
  </section>
</template>
<style scoped></style>
