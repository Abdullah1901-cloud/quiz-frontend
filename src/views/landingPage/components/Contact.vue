<template>
  <section id="contact" class="min-h-screen bg-gray-900 px-4 py-12 text-white">
    <div class="mx-auto max-w-4xl rounded-xl bg-gray-800 p-8 shadow-xl">
      <h2 class="mb-4 text-center text-3xl font-bold text-blue-400">
        📬 Hubungi Kami
      </h2>
      <p class="mb-10 text-center text-gray-300">
        Ada pertanyaan, saran, atau butuh bantuan? Kirim pesan ke kami kapan
        saja!
      </p>

      <div class="grid gap-8 md:grid-cols-2">
        <!-- Informasi Kontak -->
        <div>
          <h3 class="mb-4 text-xl font-semibold text-white">
            📞 Informasi Kontak
          </h3>
          <ul class="space-y-4 text-gray-300">
            <li><strong>📧 Email:</strong> admin@smppgri8bogor.sch.id</li>
            <li><strong>📱 Telepon:</strong> (0251) 1234-567</li>
            <li>
              <strong>🏫 Alamat:</strong> Jl. Raya Semplak Jl, Cemplang Utara No. 276, Kota Bogor,
              Jawa Barat
            </li>
            <li>
              <strong>🕒 Jam Operasional:</strong> Senin–Jumat, 07.00–15.00 WIB
            </li>
          </ul>

          <!-- Google Maps Embed -->
          <div class="mt-6 overflow-hidden rounded-lg shadow-md">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3963.6403916387567!2d106.76007877509831!3d-6.566991493426288!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69c48cdc7e21e7%3A0x79c9c423e8d8754c!2sSekolah%20Menengah%20Pertama%20PGRI%208%20Kota%20Bogor!5e0!3m2!1sid!2sid!4v1748671380652!5m2!1sid!2sid"
              width="100%"
              height="250"
              style="border: 0"
              allowfullscreen=""
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            >
            </iframe>
          </div>
        </div>

        <!-- Formulir Kontak -->
        <div>
          <h3 class="mb-4 text-xl font-semibold text-white">💬 Kirim Pesan</h3>
          <form class="space-y-4">
            <input
              type="text"
              placeholder="Nama Lengkap"
              required
              class="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <input
              type="email"
              placeholder="Alamat Email"
              required
              class="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <textarea
              placeholder="Pesan Anda..."
              rows="5"
              required
              class="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
            ></textarea>
            <button
              type="submit"
              class="rounded-lg bg-blue-500 px-6 py-3 text-white transition duration-200 hover:bg-blue-600"
            >
              Kirim
            </button>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>
