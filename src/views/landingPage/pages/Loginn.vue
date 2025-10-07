<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-gray-100 px-5 md:px-0">
    <!-- Background -->
    <div class="absolute inset-0 z-0">
      <img src="../../../assets/images/bg.jpg" alt="Background" class="h-full w-full object-cover brightness-50" />
    </div>
    <div
      class="relative z-10 flex w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white/90 shadow-lg md:flex-row">
      <!-- Logo Image -->
      <div class="flex items-center justify-center bg-transparent p-6 md:w-1/2 md:p-8">
        <img src="../../../assets/images/logoPgri.png" alt="Logo"
          class="h-40 w-auto object-contain transition-all duration-300 md:h-full md:max-h-[400px]" />
      </div>
      <!-- Login Form -->
      <div v-if="auth.loading" class="absolute inset-0 z-50 flex items-center justify-center bg-black/50">
        <div class="text-lg font-semibold text-white">🔄 Sedang masuk...</div>
      </div>
      <div class="flex w-full flex-col justify-center p-6 md:w-1/2 md:p-8">
        <form @submit.prevent="handleLogin" class="space-y-5">
          <!-- User ID -->
          <div>
            <div class="card flex justify-center">
              <FloatLabel variant="on" class="w-full">
                <InputText id="user_id" v-model="user_id" class="w-full" required />
                <label for="user_id">ID Pengguna</label>
              </FloatLabel>
            </div>
            <p v-if="user_idError" class="mt-1 text-xs text-red-500">{{ user_idError }}</p>
          </div>
          <!-- Password -->
          <div>
            <div class="card flex justify-center border-2">
              <FloatLabel variant="on" class="relative w-full">
                <InputText :type="showPassword ? 'text' : 'password'" id="password" v-model="password" required
                  class="w-full password-input" />
                <label for="password">Password</label>
                <button type="button" @click="toggleShowPassword"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
                  <i :class="showPassword ? 'pi pi-eye-slash' : 'pi pi-eye'" class="text-lg"></i>
                </button>
              </FloatLabel>
            </div>
            <p v-if="passwordError" class="mt-1 text-xs text-red-500">{{ passwordError }}</p>
          </div>
          <!-- Submit Button -->
          <button type="submit" :disabled="auth.loading"
            class="w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400">
            <span v-if="auth.loading">🔄 Memproses...</span>
            <span v-else>Login</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../../../stores/auth";
import { useToast } from "primevue/usetoast";

const user_id = ref(null);
const password = ref(null);
const user_idError = ref("");
const passwordError = ref("");
const auth = useAuthStore();
const router = useRouter();
const toast = useToast();
const validate = () => {
  user_idError.value = user_id.value ? "" : "ID Pengguna wajib diisi";
  passwordError.value = password.value ? "" : "Kata Sandi wajib diisi";
  return !user_idError.value && !passwordError.value;
};
const showPassword = ref(false)

const toggleShowPassword = () => {
  showPassword.value = !showPassword.value
}
const handleLogin = async () => {
  if (!validate()) return;
  await auth.login(user_id.value, password.value);
  if (auth.user) {
    toast.add({
      severity: "success",
      summary: "Berhasil",
      detail: "Login berhasil",
      life: 3000,
    });
    router.push(`/${auth.user.role}/dashboard`);
  } else if (auth.error) {
    // Tampilkan error umum di bawah password
    if (auth.status === 404) {
      user_idError.value = auth.error;
      passwordError.value = "";
    } else if (auth.status === 400) {
      user_idError.value = "";
      passwordError.value = auth.error;
    } else {
      user_idError.value = "";
      passwordError.value = auth.error;
    }
    toast.add({
      severity: "error",
      summary: "Gagal",
      detail: `Gagal Login : ${auth.error}`,
      life: 3000,
    });
  }
};
</script>
