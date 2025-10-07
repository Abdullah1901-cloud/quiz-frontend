<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-100 text-center p-6">
    <!-- Lottie Animation -->
    <div class="w-64 h-64">
      <lottie-player
        src="https://assets4.lottiefiles.com/packages/lf20_qp1q7mct.json"
        background="transparent"
        speed="1"
        loop
        autoplay
      ></lottie-player>
    </div>

    <!-- 404 Text -->
    <h1 class="text-6xl font-bold text-gray-800 mt-4">404</h1>
    <p class="text-xl text-gray-600 mt-2">Oops! Halaman tidak ditemukan.</p>

    <!-- Kembali ke Beranda -->
    <button
      @click="$router.push('/')"
      class="mt-6 px-6 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-full transition"
    >
      Kembali ke Beranda
    </button>
  </div>
</template>