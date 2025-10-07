<script setup>
import FloatingConfigurator from '@/layout/FloatingConfigurator.vue';
import Logo from '@/assets/images/logoPgri.png';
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
    try {
        await auth.login(user_id.value, password.value);
        toast.add({
            severity: "success",
            summary: "Berhasil",
            detail: auth.message,
            life: 3000,
        });
        router.push(`/${auth.user.role}/dashboard`);
    } catch (err) {
        // Tampilkan error umum di bawah password
        if (err.status === 404) {
            user_idError.value = err.response?.data?.message || "ID Pengguna tidak ditemukan";
            passwordError.value = "";
        } else if (err.status === 400) {
            user_idError.value = "";
            passwordError.value = err.response?.data?.message || "Kata Sandi salah";
        } else {
            user_idError.value = "";
            passwordError.value = err.response?.data?.message;
        }
        toast.add({
            severity: "error",
            summary: "Gagal",
            detail: err.response?.data?.message || "Terjadi kesalahan saat login",
            life: 5000,
        });
    }
};
</script>

<template>
    <FloatingConfigurator />
    <div
        class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden">
        <div class="flex flex-col items-center justify-center">
            <div
                style="border-radius: 56px; padding: 0.3rem; background: linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%)">
                <div class="w-full bg-surface-0 dark:bg-surface-900 pt-10 pb-20 px-8 sm:px-20"
                    style="border-radius: 53px">
                    <div class="text-center mb-8 ">
                        <div class="h-28 flex items-center justify-center">
                            <img :src="Logo" alt="Logo-PGRI" class="h-full w-auto">
                        </div>
                        <div class="text-surface-900 dark:text-surface-0 text-3xl font-medium mb-4">PLATFORM TUGAS</div>
                        <span class="text-muted-color font-medium">Masuk untuk melanjutkan</span>
                    </div>

                    <form @submit.prevent="handleLogin">
                        <label for="user_id"
                            class="block text-surface-900 dark:text-surface-0 text-xl font-medium mb-2">ID
                            Pengguna</label>
                        <InputText id="user_id" type="text" placeholder="ID Pengguna" class="w-full md:w-[30rem] mb-2"
                            v-model="user_id" />
                        <p v-if="user_idError" class="mt-1 text-xs text-red-500 mb-4">{{ user_idError }}</p>
                        <label for="password"
                            class="block text-surface-900 dark:text-surface-0 font-medium text-xl mb-2">Password</label>
                        <Password id="password" v-model="password" placeholder="Password" :toggleMask="true"
                            class="mb-2" fluid :feedback="false"></Password>
                        <p v-if="passwordError" class="mt-1 text-xs text-red-500 mb-4">{{ passwordError }}</p>
                        <Button :label="auth.loading ? '🔄 Memproses...' : 'Login'" class="w-full" type="submit"
                            :disabled="auth.loading">
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.pi-eye {
    transform: scale(1.6);
    margin-right: 1rem;
}

.pi-eye-slash {
    transform: scale(1.6);
    margin-right: 1rem;
}
</style>
