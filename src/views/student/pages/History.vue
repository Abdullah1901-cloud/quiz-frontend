<script setup>
import { useAuthStore } from '@/stores/auth';
import { studentQuizz } from '@/stores/student/quiz';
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
const quizzes = ref([]);
const TIMEZONE = 'Asia/Jakarta';
const showResultDialog = ref(false);
const selectedQuiz = ref(null);
onMounted(async () => {
  try {
    await authStore.fetchUser();
    await quizStore.fetchHistoryQuizzes();
    quizzes.value = quizStore.historyQuizzes;
  } catch (error) {

  }
});
async function quizzAttempt(quizId) {
  try {
    await quizStore.fetchHistoryQuizWithQuestions(quizId.quiz_id);
    selectedQuiz.value = quizStore.historyQuizDetails;
    console.log(selectedQuiz.value);
    showResultDialog.value = true;
  } catch (err) {
    console.error(err);
  }
}
const getPhotoUrl = (photoPath) => {
  console.log(photoPath);
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};

function formatDate(dateStr) {
  return dateStr
    ? dayjs.utc(dateStr).tz(TIMEZONE).format('DD/MM/YYYY HH:mm:ss')
    : '-';
}

</script>
<template>
  <div class="min-h-screen p-4 bg-white dark:bg-gray-900 rounded-lg shadow-md">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card v-for="quiz in quizzes" :key="quiz.quiz_id" class="w-full overflow-hidden">
        <template #header>
          <div class="h-[200px] w-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
            <img v-if="quiz.images" :src="getPhotoUrl(quiz.images)" alt="Quiz Photo"
              class="w-full h-full object-cover" />
            <span v-else class="text-gray-400 dark:text-gray-500 text-sm">
              Tidak ada gambar
            </span>
          </div>
        </template>
        <template #title>
          <h3 class="text-xl font-semibold text-gray-900 dark:text-white">{{ quiz.study_material }}</h3>
        </template>
        <template #subtitle>
          <p class="text-base text-gray-500 dark:text-gray-400">Score : {{ quiz.score }}</p>
        </template>
        <template #content>
          <div class="flex-1 space-y-1">
            <p class="text-base text-gray-500 dark:text-gray-400">
              <span class="font-medium">Durasi Pengerjaan :</span> {{ quiz.duration_formatted }}
            </p>
            <p class="text-base text-gray-500 dark:text-gray-400">
              <span class="font-medium">Total Soal :</span> {{ quiz.total_questions }}
            </p>
            <p class="text-base text-gray-500 dark:text-gray-400">
              <span class="font-medium">Jawaban Benar :</span> {{ quiz.correct_answers }}
            </p>
          </div>
        </template>
        <template #footer>
          <div class="space-y-2 mt-2">
            <div class="text-sm text-gray-800 dark:text-gray-200">
              <strong>Mulai:</strong> {{ formatDate(quiz.started_at) }}
            </div>
            <div class="text-sm text-gray-800 dark:text-gray-200">
              <strong>Selesai:</strong> {{ formatDate(quiz.finished_at) }}
            </div>
            <div class="flex gap-2">
              <Button label="Lihat Hasil" severity="info" class="w-full" @click="quizzAttempt(quiz)" />
            </div>
          </div>
        </template>
      </Card>
    </div>
  </div>
  <Dialog v-model:visible="showResultDialog" modal header="Hasil Quiz" :style="{ width: '50rem' }" class="mx-4">
    <div v-if="selectedQuiz">
      <!-- Info Umum -->
      <h2 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">{{ selectedQuiz.study_material }}</h2>
      <div class="text-gray-700 dark:text-gray-300 space-y-1 mb-4">
        <p><strong>Score:</strong> {{ selectedQuiz.score }}</p>
        <p><strong>Total Soal:</strong> {{ selectedQuiz.total_questions }}</p>
        <p><strong>Jawaban Benar:</strong> {{ selectedQuiz.correct_answers }}</p>
        <p><strong>Durasi:</strong> {{ selectedQuiz.duration_formatted }}</p>
        <p><strong>Mulai:</strong> {{ formatDate(selectedQuiz.started_at) }}</p>
        <p><strong>Selesai:</strong> {{ formatDate(selectedQuiz.finished_at) }}</p>
      </div>

      <!-- List Soal -->
      <div v-for="(q, qIndex) in selectedQuiz.questions" :key="q.question_id"
        class="mb-6 p-4 border rounded-lg dark:border-gray-700">
        <h3 class="font-semibold text-lg text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
          <!-- Nomor soal -->
          <span>{{ qIndex + 1 }}.</span>
          <span>{{ q.question_text }}</span>
          <!-- Ikon X kalau soal tidak dijawab -->
          <p v-if="!q.options.some(o => o.is_selected)" class=" text-red-500 italic text-sm">Tidak Dijawab</p>
        </h3>


        <!-- Gambar Soal (jika ada) -->
        <div v-if="q.question_image" class="mb-3">
          <img :src="getPhotoUrl(q.question_image)" alt="Question Image"
            class="max-h-60 rounded-lg object-contain mx-auto" />
        </div>

        <!-- List Options -->
        <ul class="space-y-2">
          <li v-for="opt in q.options" :key="opt.option_id">
            <div class="flex items-center gap-3 p-2 rounded-lg border" :class="[
              opt.is_selected && opt.is_correct
                ? 'bg-green-100 border-green-400 text-green-700 dark:bg-green-900 dark:border-green-500 dark:text-green-200'
                : opt.is_selected && !opt.is_correct
                  ? 'bg-red-100 border-red-400 text-red-700 dark:bg-red-900 dark:border-red-500 dark:text-red-200'
                  : !opt.is_selected && opt.is_correct
                    ? 'bg-green-50 border-green-300 text-green-600 dark:bg-green-800 dark:border-green-400 dark:text-green-100'
                    : 'bg-gray-50 border-gray-200 text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200'
            ]">
              <!-- Icon status -->
              <span v-if="opt.is_selected && opt.is_correct"
                class="pi pi-check-circle text-green-600 dark:text-green-300"></span>
              <span v-else-if="opt.is_selected && !opt.is_correct"
                class="pi pi-times-circle text-red-600 dark:text-red-300"></span>
              <span v-else-if="!opt.is_selected && opt.is_correct"
                class="pi pi-check text-green-600 dark:text-green-300"></span>
              <span v-else class="pi pi-circle-fill text-gray-400 dark:text-gray-500 text-xs"></span>

              <!-- Teks + Gambar opsi -->
              <div class="flex flex-col">
                <span>{{ opt.option_text }}</span>
                <img v-if="opt.option_image" :src="getPhotoUrl(opt.option_image)" alt="Option Image"
                  class="max-h-32 mt-2 rounded object-contain" />
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </Dialog>
</template>
