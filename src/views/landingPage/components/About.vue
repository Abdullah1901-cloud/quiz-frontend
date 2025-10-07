<script setup>
import logoPlatformTugas from '@/assets/images/logoPlatformTugas.png'

</script>

<template>
  <section id="about" class="bg-gray-200 py-20">
    <div class="items-center justify-center">
      <div class="mx-auto grid w-11/12 grid-cols-1 items-start gap-5 md:grid-cols-2">
        <div class="flex justify-center">
          <img :src="logoPlatformTugas" alt="Platform Tugas" class="w-64 md:w-96" />
        </div>
        <div>
          <h3 class="mb-5 text-center text-2xl font-bold md:text-left md:text-4xl">
            Tentang Platform Tugas
          </h3>
          <p class="mb-4 text-justify">
            Website ini dikembangkan sebagai solusi inovatif untuk mendukung
            proses pembelajaran digital di SMP PGRI 8 Kota Bogor. Menggabungkan
            teknologi dengan pendekatan gamifikasi, platform ini dirancang agar
            siswa dapat belajar dan mengerjakan tugas dengan cara yang lebih
            menyenangkan, interaktif, dan memotivasi.
          </p>
          <p class="text-justify md:text-left">
            🎯 Website ini bertujuan untuk:
          </p>
          <ol class="mb-5 ml-5 list-decimal text-justify md:text-left">
            <li>Meningkatkan keterlibatan siswa dalam pembelajaran.</li>
            <li>Menyediakan ruang tugas yang efisien dan terstruktur.</li>
            <li>
              Mendorong semangat belajar melalui sistem poin, level, dan
              tantangan.
            </li>
            <li>
              Mempermudah guru dalam memberikan dan mengevaluasi tugas siswa
              secara digital.
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>
</template>
