<template>
  <div class="bg-gray-900 text-white min-h-screen flex items-center justify-center p-4">
    <div id="app" class="w-full max-w-4xl relative">

      <!-- Header -->
      <header v-if="!quizCompleted" class="mb-8 text-center relative">
        <h1
          class="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500 mb-2">
          {{ quiz.study_material }}
        </h1>
        <div class="flex justify-between items-center">
          <div class="text-left flex items-center space-x-3">
            <!-- Hamburger for mobile -->
            <button
              @click="showNav = !showNav"
              class="md:hidden inline-flex items-center justify-center p-2 rounded-md bg-gray-800 hover:bg-gray-700"
            >
              <svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <p class="text-sm md:text-base text-cyan-300">
              Soal <span class="font-bold text-white">{{ currentQuestionIndex + 1 }}</span>
              /{{ questions.length }}
            </p>
          </div>
          <div class="text-right">
            <div class="inline-block px-4 py-2 rounded-full bg-gray-800 border border-cyan-400/50">
              <div class="flex items-center space-x-2">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-cyan-400 pulse-slow" fill="none"
                  viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span class="font-mono">{{ formatTime(timer) }}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <!-- Layout Wrapper -->
      <div class="flex flex-col md:flex-row gap-6">
        <!-- Quiz Content -->
        <transition name="fade" mode="out-in" class="flex-1">
          <div :key="quizCompleted ? 'result' : currentQuestionIndex" class="flex-1">
            <!-- Quiz Questions -->
            <div v-if="!quizCompleted"
              class="glass-card rounded-xl p-6 md:p-8 border border-cyan-400/30 shadow-lg transition-all duration-500">

              <!-- Question -->
              <div class="mb-8">
                <h2 class="text-xl md:text-2xl font-medium mb-4 text-cyan-100">
                  {{ currentQuestion.question_text }}
                </h2>
                <div v-if="currentQuestion.image" class="mt-4 rounded-lg overflow-hidden border border-cyan-400/30">
                  <img :src="getPhotoUrl(currentQuestion.image)" alt="" class="max-h-60 rounded-lg object-contain mx-auto"
                    @error="onImageError($event)" />
                </div>
              </div>

              <!-- Answers -->
              <div class="space-y-4 mb-8">
                <button
                  v-for="(answer, index) in currentQuestion.options"
                  :key="answer.id"
                  @click="selectAnswer(index)"
                  :class="{
                    'hologram-effect border-cyan-400': selectedAnswerIndex === index,
                    'hover:border-cyan-400/50': selectedAnswerIndex === null,
                    'bg-gray-800/50': selectedAnswerIndex !== index
                  }"
                  class="w-full text-left p-4 rounded-lg border border-gray-700 transition-all duration-300 flex items-start">
                  <div
                    class="flex-shrink-0 h-5 w-5 rounded-full border border-cyan-400 mr-3 mt-1 flex items-center justify-center">
                    <div v-if="selectedAnswerIndex === index" class="h-3 w-3 rounded-full bg-cyan-400"></div>
                  </div>
                  <div class="flex-1">
                    <p class="text-white">{{ answer.option_text }}</p>
                    <div v-if="answer.image" class="mt-2">
                      <img :src="getPhotoUrl(answer.image)" alt=""
                        class="max-w-full max-h-40 rounded border border-gray-700" @error="onImageError($event)" />
                    </div>
                  </div>
                </button>
              </div>

              <!-- Navigation -->
              <div class="flex justify-between">
                <button
                  @click="previousQuestion"
                  :disabled="currentQuestionIndex === 0"
                  :class="{
                    'opacity-50 cursor-not-allowed': currentQuestionIndex === 0,
                    'hover:bg-cyan-600': currentQuestionIndex > 0
                  }"
                  class="px-6 py-2 rounded-lg bg-cyan-700/50 border border-cyan-400/30 transition-colors duration-300 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24"
                    stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                  </svg>
                  Sebelumnya
                </button>
                <button
                  @click="nextQuestion"
                  :disabled="currentQuestionIndex === questions.length - 1 && !allAnswered"
                  :class="{
                    'opacity-50 cursor-not-allowed': currentQuestionIndex === questions.length - 1 && !allAnswered,
                    'hover:bg-blue-600': selectedAnswerIndex !== null || currentQuestionIndex < questions.length - 1
                  }"
                  class="px-6 py-2 rounded-lg bg-blue-600/80 border border-blue-400/30 transition-colors duration-300 flex items-center">
                  {{ currentQuestionIndex === questions.length - 1 ? 'Selesai' : 'Selanjutnya' }}
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 ml-2" fill="none" viewBox="0 0 24 24"
                    stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- Results -->
            <div v-else class="glass-card rounded-xl p-8 text-center border border-cyan-400/30">
              <div class="mb-6">
                <img :src="finish" alt="finish.png" class="mx-auto rounded-lg max-w-full h-auto mb-6" />
              </div>
              <h2 class="text-3xl font-bold text-cyan-400 mb-4">Kuis Selesai!</h2>
              <p class="text-xl mb-6">
                Kamu telah menyelesaikan semua soal dalam waktu
                <span class="font-mono text-cyan-300">{{ duration }}</span>
              </p>
              <div class="bg-gray-800/50 rounded-lg p-6 mb-8 inline-block">
                <p class="text-sm text-gray-300">Skor Kamu</p>
                <p class="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
                  {{ score }}
                </p>
              </div>
              <div>
                <button @click="backToDashboard"
                  class="px-8 py-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors duration-300">
                  Kembali ke Dashboard
                </button>
              </div>
            </div>
          </div>
        </transition>

        <!-- Question Navigation (Desktop) -->
        <div v-if="!quizCompleted"
          class="hidden md:block w-48 bg-gray-800/70 border border-cyan-400/30 rounded-lg p-4 self-center sticky top-24">
          <h3 class="text-lg font-semibold mb-4 text-center">Navigasi</h3>
          <div class="grid grid-cols-5 gap-2">
            <button
              v-for="(q, idx) in questions"
              :key="idx"
              @click="goToQuestion(idx)"
              :class="{
                'bg-cyan-500 text-white': idx === currentQuestionIndex,
                'bg-green-400': answers[idx] !== null && idx !== currentQuestionIndex,
                'bg-gray-600': answers[idx] === null && idx !== currentQuestionIndex
              }"
              class="w-8 h-8 rounded-md text-sm font-bold"
            >
              {{ idx + 1 }}
            </button>
          </div>
        </div>
      </div>

      <!-- Mobile Navigation Drawer -->
      <transition name="fade">
        <div v-if="showNav && !quizCompleted" class="fixed inset-0 bg-black/80 z-50 flex justify-center items-center">
          <div class="bg-gray-900 p-6 rounded-xl w-64">
            <h3 class="text-lg font-semibold mb-4 text-center">Navigasi Soal</h3>
            <div class="grid grid-cols-5 gap-2 mb-4">
              <button
                v-for="(q, idx) in questions"
                :key="idx"
                @click="goToQuestion(idx); showNav = false"
                :class="{
                  'bg-cyan-500 text-white': idx === currentQuestionIndex,
                  'bg-green-400': answers[idx] !== null && idx !== currentQuestionIndex,
                  'bg-gray-600': answers[idx] === null && idx !== currentQuestionIndex
                }"
                class="w-8 h-8 rounded-md text-sm font-bold"
              >
                {{ idx + 1 }}
              </button>
            </div>
            <button @click="showNav = false"
              class="mt-2 w-full px-4 py-2 bg-cyan-600 rounded-lg hover:bg-cyan-700">
              Tutup
            </button>
          </div>
        </div>
      </transition>

      <!-- Overlay -->
      <transition name="fade">
        <div v-if="showOverlay" class="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div
            class="bg-gray-900/90 text-white p-8 rounded-xl text-center max-w-lg mx-auto shadow-2xl animate-scale-up space-y-6">

            <!-- Level Up -->
            <template v-if="levelInfoData">
              <h2 class="text-4xl font-bold text-yellow-400 mb-4">Level Naik!</h2>
              <p class="text-lg mb-4">
                Kamu sekarang level <span class="font-bold">{{ levelInfoData.newLevel }}</span>
              </p>
              <img :src="LevelUp" alt="Level Up" class="mx-auto max-h-40 mb-4" />
            </template>

            <!-- Badges -->
            <template v-if="badgeList.length">
              <h2 class="text-3xl font-bold text-cyan-400 mb-4">Kamu dapat badge baru!</h2>
              <div class="grid grid-cols-2 gap-4">
                <div v-for="badge in badgeList" :key="badge.badgeId" class="bg-gray-800 rounded-lg p-3">
                  <img :src="getPhotoUrl(badge.image_url)" alt="Badge" class="mx-auto max-h-20 mb-2" />
                  <h3 class="text-lg font-semibold">{{ badge.name }}</h3>
                  <p class="text-xs text-gray-300">{{ badge.description }}</p>
                </div>
              </div>
            </template>

          </div>
        </div>
      </transition>

    </div>
  </div>
</template>


<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';
import dayjs from 'dayjs';
import { quizAttempt } from '@/stores/student/quizAttempt';
import finish from '@/assets/images/finish.png';
import { useStrictPenalty } from '@/composables/useStrictPenalty';
import LevelUp from '@/assets/images/Level-Up.jpg';

const route = useRoute();
const router = useRouter();
const quizStore = quizAttempt();
const showOverlay = ref(false);
const levelInfoData = ref(null);
const badgeList = ref([]);
const quiz = computed(() => quizStore.quiz || {});
const questions = computed(() => quizStore.question || []);
const strictEnabled = computed(() => !!quiz.value?.strict);
const attemptUuidRef = computed(() => quiz.value?.attempt_uuid || null);
const currentQuestionIndex = ref(0);
const selectedAnswerIndex = ref(null);
const answersMap = reactive({});
const timer = ref(0);
const initialTimer = ref(0);
const timerInterval = ref(null);
const quizCompleted = ref(false);
const score = ref(0);
const duration = ref(null);
const endTimeRef = ref(null);
// Tambahkan state baru
const answers = ref(Array(questions.value.length).fill(null))
const showNav = ref(false)

// Computed untuk cek apakah semua soal sudah dijawab
const allAnswered = computed(() => answers.value.every(a => a !== null))
function populateAnswersFromMap() {
  // set panjang array sesuai jumlah soal saat ini
  const len = Array.isArray(questions.value) ? questions.value.length : 0
  answers.value = Array(len).fill(null)

  // isi berdasarkan answersMap (jika ada)
  questions.value.forEach((q, idx) => {
    if (!q || q.id === undefined || q.options == null) return
    const savedOptionId = answersMap[q.id]
    if (savedOptionId === null || savedOptionId === undefined) return

    // cari index option yang cocok dengan option_id
    const selIdx = (q.options || []).findIndex(o => o.id === savedOptionId)
    if (selIdx >= 0) {
      answers.value[idx] = selIdx
    }
  })
}
// Fungsi navigasi ke soal tertentu
function goToQuestion(index) {
  currentQuestionIndex.value = index
  selectedAnswerIndex.value = answers.value[index]
}

function handlePenaltyResponse(data) {
  if (data.action === 'penalty' && data.new_end_time) {
    endTimeRef.value = data.new_end_time; // ✅ update end time
    updateTimer(); // langsung hitung ulang
  } else if (data.action === 'auto_submit') {
    score.value = data.submission?.totalScore ?? 0;
    duration.value = data.submission?.duration || 0;
    quizCompleted.value = true;
    if (timerInterval.value) {
      clearInterval(timerInterval.value);
      timerInterval.value = null;
    }
  }
}
const getPhotoUrl = (photoPath) => {
  console.log(photoPath);
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};
// pasang strict listener (auto aktif saat strictEnabled & attemptUuidRef terpenuhi)
const { isActive } = useStrictPenalty({
  attemptUuidRef,
  enabledRef: strictEnabled,
  onPenalty: handlePenaltyResponse,
  debug: true,
});


const currentQuestion = computed(
  () => questions.value[currentQuestionIndex.value] || { options: [] }
);

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
async function showOverlays(levelInfo, badges) {
  // Simpan data level dan badge
  levelInfoData.value = levelInfo || null;
  badgeList.value = badges || [];

  // Tampilkan overlay kalau ada data
  showOverlay.value = !!(levelInfo || (badges && badges.length));

  // Auto-hide overlay setelah 3 detik
  if (showOverlay.value) {
    setTimeout(() => {
      showOverlay.value = false;
    }, 3000);
  }
}
function onImageError(e) { e.target.src = '/fallback.png'; }
function backToDashboard() {
  quizStore.$reset();
  router.push('/student/dashboard');
}

async function loadQuiz() {
  try {
    const qz = quizStore.quiz;
    if (!qz || !qz.attempt_uuid || !qz.end_time) {
      quizStore.$reset();
      router.push('/student/dashboard');
      return;
    }

    endTimeRef.value = qz.end_time; // ✅ set awal dari backend
    updateTimer();
    initialTimer.value = timer.value;

    timerInterval.value = setInterval(() => {
      updateTimer();
      if (timer.value <= 0) {
        clearInterval(timerInterval.value);
        timerInterval.value = null;
        submitQuiz(true);
      }
    }, 1000);

    await restoreTempAnswers();
    syncSelectedIndex();
  } catch (err) {
    console.error('loadQuiz error', err);
    router.push('/student/dashboard');
  }
}



function updateTimer() {
  if (!endTimeRef.value) return;
  timer.value = Math.max(0, dayjs(endTimeRef.value).diff(dayjs(), 'second'));
}

async function restoreTempAnswers() {
  try {
    const resp = await axios.get(`/quiz-attempts/temp-answers/${attemptUuidRef.value}`, { withCredentials: true });
    const tempAnswers = resp.data?.tempAnswers || [];
    tempAnswers.forEach(t => {
      if (t.option_id !== null && t.option_id !== undefined) {
        // tetap isi answersMap dulu
        answersMap[t.question_id] = t.option_id;
      }
    });

    // Setelah isi answersMap, populate array answers agar navigasi tahu soal yang sudah dijawab
    populateAnswersFromMap();
  } catch (err) {
    console.error('restoreTempAnswers error', err);
  }
}

watch(questions, (newQ, oldQ) => {
  // setiap kali questions berubah, rebuild answers array dari answersMap
  populateAnswersFromMap();
}, { immediate: true })

function selectAnswer(index) {
  selectedAnswerIndex.value = index;

  const q = currentQuestion.value;
  const opt = q.options[index];
  if (!q || !opt) return;

  // Update jawaban ke answersMap (sudah ada)
  answersMap[q.id] = opt.id;
  debouncedSaveTemp(q.id, opt.id);

  // 🔥 Tambahan untuk navigasi soal
  answers.value[currentQuestionIndex.value] = index;
}

function syncSelectedIndex() {
  const q = currentQuestion.value;
  if (!q || !q.id) {
    selectedAnswerIndex.value = null;
    return;
  }

  // Cek dari answers array (lebih cepat & sesuai UI)
  const a = answers.value[currentQuestionIndex.value];
  if (a !== null && a !== undefined) {
    selectedAnswerIndex.value = a;
    return;
  }

  // Fallback ke answersMap (mis. options mungkin belum dipopulated saat populate dijalankan)
  const savedOptionId = answersMap[q.id];
  if (!savedOptionId) {
    selectedAnswerIndex.value = null;
    return;
  }
  const idx = q.options.findIndex(o => o.id === savedOptionId);
  selectedAnswerIndex.value = idx >= 0 ? idx : null;
}

let saveTimer = null;
function debouncedSaveTemp(question_id, option_id) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTempAnswer(question_id, option_id).catch(err => console.error(err));
  }, 300);
}

async function saveTempAnswer(question_id, option_id) {
  if (!attemptUuidRef.value) return;
  try {
    await axios.post('/quiz-attempts/save-temp-answer', {
      attempt_uuid: attemptUuidRef.value,
      question_id,
      option_id: option_id || null
    }, { withCredentials: true });
  } catch (err) {
    console.error('saveTempAnswer error', err);
  }
}

function previousQuestion() {
  if (currentQuestionIndex.value > 0) {
    currentQuestionIndex.value--;
    syncSelectedIndex();
  }
}
function nextQuestion() {
  if (currentQuestionIndex.value < questions.value.length - 1) {
    currentQuestionIndex.value++;
    syncSelectedIndex();
  } else {
    submitQuiz(false);
  }
}

let submitting = false;
async function submitQuiz(auto = false) {
  if (!attemptUuidRef.value) return;
  if (submitting) return;
  submitting = true;

  try {
    const resp = await axios.post(`/quiz-attempts/submit-final-answers/${attemptUuidRef.value}`, { force: false }, { withCredentials: true });

    const submission = resp.data;
    score.value = submission?.score ?? 0;
    duration.value = submission?.duration || 0;

    // cek levelUpInfo dan earnedBadges
    const levelInfo = submission?.levelUpInfo || null;
    const badges = submission?.earnedBadges || [];
    console.log(levelInfo);
    console.log(badges);

    if (levelInfo || badges.length) {
      await showOverlays(levelInfo, badges);
      // tunggu semua overlay selesai sebelum tampil results
      setTimeout(() => {
        quizCompleted.value = true;
      }, (levelInfo ? 1 : 0 + badges.length) * 300); // 2 detik + 0.3 detik delay tiap overlay
    } else {
      quizCompleted.value = true;
    }

    if (timerInterval.value) {
      clearInterval(timerInterval.value);
      timerInterval.value = null;
    }
  } catch (err) {
    console.error('submitQuiz error', err);
  } finally {
    submitting = false;
  }
}


onMounted(loadQuiz);
onBeforeUnmount(() => {
  if (timerInterval.value) clearInterval(timerInterval.value);
});
</script>



<style scoped>
@keyframes scale-up {
  0% {
    transform: scale(0.5);
    opacity: 0;
  }

  50% {
    transform: scale(1.1);
    opacity: 1;
  }

  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.animate-scale-up {
  animation: scale-up 0.6s ease forwards;
}

.hologram-effect {
  box-shadow: 0 0 15px rgba(0, 255, 255, 0.5),
    0 0 30px rgba(0, 255, 255, 0.3),
    0 0 45px rgba(0, 255, 255, 0.1);
}

.hologram-effect:hover {
  box-shadow: 0 0 20px rgba(0, 255, 255, 0.7),
    0 0 40px rgba(0, 255, 255, 0.4),
    0 0 60px rgba(0, 255, 255, 0.2);
}

.glass-card {
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  background-color: rgba(17, 25, 40, 0.75);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>