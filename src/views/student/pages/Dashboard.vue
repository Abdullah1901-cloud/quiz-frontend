<script setup>
import { useAuthStore } from '@/stores/auth';
import { studentQuizz } from '@/stores/student/quiz';
import { quizAttempt } from '@/stores/student/quizAttempt';
import { onMounted, ref, computed } from 'vue';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useToast } from 'primevue/usetoast';
import timezone from 'dayjs/plugin/timezone';
import axios from 'axios';
import { useConfirm } from "primevue/useconfirm";
import router from '@/router';

dayjs.extend(utc);
dayjs.extend(timezone);
const confirm = useConfirm();
const toast = useToast();
const authStore = useAuthStore();
const quizStore = studentQuizz();
const quizAttemptStore = quizAttempt();
const quizzes = ref([]);
const TIMEZONE = 'Asia/Jakarta';

onMounted(async () => {
  try {
    await authStore.fetchUser();
    await quizStore.fetchActiveQuizzes();
    quizzes.value = quizStore.activeQuizzes;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      quizzes.value = [];
      toast.add({
        severity: 'info',
        summary: 'Tidak ada kuis aktif',
        detail: 'Saat ini tidak ada kuis yang tersedia.',
        life: 3000
      });
    } else {
      console.error(error);
      toast.add({
        severity: 'error',
        summary: 'Gagal memuat kuis',
        detail: 'Terjadi kesalahan saat memuat data kuis.',
        life: 3000
      });
    }
  }
});

const getPhotoUrl = (photoPath) => {
  console.log(photoPath);
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};

function formatDate(dateStr) {
  return dateStr
    ? dayjs.utc(dateStr).tz(TIMEZONE).format('DD/MM/YYYY HH:mm')
    : '-';
}

const quizzAttempt = (quiz) => {
  // tentukan pesan sesuai strict atau tidak
  const message = quiz.strict
    ? 'Kuis bersifat ketat, Anda tidak dapat membuka tab lain atau keluar dari halaman ini. Pastikan Anda benar-benar siap.'
    : 'Pastikan Anda sudah siap. Jika sudah dimulai, Anda tidak dapat membatalkan kuis ini.';

  const header = quiz.strict
    ? 'Kuis Ketat - Anda yakin ingin memulai?'
    : 'Anda yakin ingin memulai kuis?';

  confirm.require({
    message,
    header,
    icon: 'pi pi-info-circle',
    rejectLabel: 'Batal',
    rejectProps: {
      label: 'Batal',
      severity: 'secondary',
      outlined: true
    },
    acceptProps: {
      label: 'Mulai',
      severity: 'warn'
    },
    accept: async () => {
      try {
        await quizAttemptStore.startQuiz(quiz.id);
        router.push({
          name: 'student.quiz.attempt',
          params: { quizAttemptId: quizAttemptStore.quizAttemptUuid }
        });
        toast.add({
          severity: 'success',
          summary: 'Dimulai',
          detail: 'Kuis Berhasil dimulai',
          life: 3000
        });
      } catch (err) {
        console.error(err);
        toast.add({
          severity: 'error',
          summary: 'Gagal',
          detail: `${quizAttemptStore.error}`,
          life: 3000
        });
        quizAttemptStore.error = null;
      }
    }
  });
};

</script>
<template>
  <div class="min-h-screen p-4 bg-white dark:bg-gray-900 rounded-lg shadow-md">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card v-for="quiz in quizzes" :key="quiz.id" class="w-full overflow-hidden">
        <template #header>
          <div class="h-[200px] w-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
            <img v-if="quiz.image" :src="getPhotoUrl(quiz.image)" alt="Quiz Photo" class="w-full h-full object-cover" />
            <span v-else class="text-gray-400 dark:text-gray-500 text-sm">
              Tidak ada gambar
            </span>
          </div>
        </template>
        <template #title>
          <h3 class="text-xl font-semibold text-gray-900 dark:text-white">{{ quiz.study_material }}</h3>
        </template>
        <template #subtitle>
          <p class="text-base text-gray-500 dark:text-gray-400">Deskripsi : {{ quiz.description }}</p>
        </template>
        <template #content>
          <div class="flex-1 space-y-1">
            <p class="text-base text-gray-500 dark:text-gray-400">
              <span class="font-medium">Mata Pelajaran:</span> {{ quiz.coursesIdDetails.nama_mapel }}
            </p>
            <p class="text-base text-gray-500 dark:text-gray-400">
              <span class="font-medium">Guru:</span> {{ quiz.teacherDetails.name }}
            </p>
            <p class="text-base text-gray-500 dark:text-gray-400">
              <span class="font-medium">Kelas:</span> {{ quiz.classDetails.class_name }}
            </p>
          </div>
        </template>
        <template #footer>
          <div class="space-y-2 mt-2">
            <div class="text-sm text-gray-800 dark:text-gray-200">
              <strong>Jumlah Soal:</strong> {{ quiz.total_question }} Soal
            </div>
            <div class="text-sm text-gray-800 dark:text-gray-200">
              <strong>Waktu Pengerjaan:</strong> {{ quiz.duration }} Menit
            </div>
            <div class="text-sm text-gray-800 dark:text-gray-200">
              <strong>Mulai:</strong> {{ formatDate(quiz.start) }}
            </div>
            <div class="text-sm text-gray-800 dark:text-gray-200">
              <strong>Selesai:</strong> {{ formatDate(quiz.end) }}
            </div>
            <div class="flex gap-2">
              <Button label="Kerjakan Kuis" severity="warn" class="w-full" @click="quizzAttempt(quiz)" />
            </div>
          </div>
        </template>
      </Card>
    </div>
  </div>
</template>
