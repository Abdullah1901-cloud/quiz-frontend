<script setup>
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

const oldPassword = ref('')
const newPassword = ref('')
const confirmNewPassword = ref('')
const loading = ref(false)
const showOld = ref(false)
const showNew = ref(false)
const showConfirm = ref(false)
const toast = useToast()
const auth = useAuthStore()
const validate = () => {
  if (!oldPassword.value || !newPassword.value || !confirmNewPassword.value) {
    toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Semua kolom wajib diisi', life: 3000 })
    return false
  }
  if (newPassword.value.length < 8) {
    toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Password baru minimal 6 karakter', life: 3000 })
    return false
  }
  if (newPassword.value !== confirmNewPassword.value) {
    toast.add({ severity: 'error', summary: 'Gagal', detail: 'Konfirmasi password tidak cocok', life: 3000 })
    return false
  }
  return true
}

const submit = async () => {
  if (!validate()) return
  loading.value = true
  await auth.fetchUser()
  try {
    const response = await axios.patch(`/users/change-password/${auth.user.uuid}`, {
      oldPassword: oldPassword.value,
      newPassword: newPassword.value,
      confirmNewPassword: confirmNewPassword.value,
      updated_by: auth.user.user_id,
      updated_by_role: auth.user.role
    })
    if (response.status === 200) {
      toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Password berhasil diubah', life: 3000 })
      oldPassword.value = ''
      newPassword.value = ''
      confirmNewPassword.value = ''
    }
  } catch (error) {
    if (error.response && error.response.status === 400) {
      toast.add({ severity: 'error', summary: 'Gagal', detail: error.response.data.message || 'Gagal mengubah password', life: 3000 })
    } else {
      toast.add({ severity: 'error', summary: 'Gagal', detail: 'Gagal mengubah password', life: 3000 })
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div
    class="min-h-screen flex flex-col items-center justify-center py-10 bg-gray-100 dark:bg-gray-900 transition-colors">
    <div
      class="bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-lg p-8 w-full max-w-md flex flex-col items-center">
      <h2 class="text-2xl font-bold text-indigo-700 dark:text-indigo-300 mb-6">Ubah Password</h2>
      <form class="w-full flex flex-col gap-5" @submit.prevent="submit">
        <div>
          <label class="block mb-1 font-semibold text-gray-700 dark:text-gray-200">Password Lama</label>
          <div class="relative">
            <input :type="showOld ? 'text' : 'password'" v-model="oldPassword"
              class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:focus:ring-indigo-600 transition"
              placeholder="Masukkan password lama" autocomplete="current-password" required />
            <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-500"
              @click="showOld = !showOld" tabindex="-1">
              <i :class="showOld ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
            </button>
          </div>
        </div>
        <div>
          <label class="block mb-1 font-semibold text-gray-700 dark:text-gray-200">Password Baru</label>
          <div class="relative">
            <input :type="showNew ? 'text' : 'password'" v-model="newPassword"
              class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:focus:ring-indigo-600 transition"
              placeholder="Masukkan password baru" autocomplete="new-password" required minlength="6" />
            <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-500"
              @click="showNew = !showNew" tabindex="-1">
              <i :class="showNew ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
            </button>
          </div>
        </div>
        <div>
          <label class="block mb-1 font-semibold text-gray-700 dark:text-gray-200">Konfirmasi Password Baru</label>
          <div class="relative">
            <input :type="showConfirm ? 'text' : 'password'" v-model="confirmNewPassword"
              class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:focus:ring-indigo-600 transition"
              placeholder="Ulangi password baru" autocomplete="new-password" required minlength="6" />
            <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-500"
              @click="showConfirm = !showConfirm" tabindex="-1">
              <i :class="showConfirm ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
            </button>
          </div>
        </div>
        <button type="submit"
          class="mt-4 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow transition font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
          :disabled="loading">
          <i v-if="loading" class="pi pi-spin pi-spinner"></i>
          Simpan Perubahan
        </button>
      </form>
    </div>
  </div>
</template>
