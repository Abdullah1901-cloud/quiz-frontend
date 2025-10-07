<script setup>
import { useAuthStore } from '@/stores/auth';
import { quizzesData } from '@/stores/quizzes';
import { onMounted, ref, computed } from 'vue';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useToast } from 'primevue/usetoast';
import timezone from 'dayjs/plugin/timezone';
import { classData } from '@/stores/classes';
import { coursesData } from '@/stores/courses';
import axios from 'axios';

// Etc variables
const toast = useToast();
const classStore = classData();
const courseStore = coursesData();
dayjs.extend(utc);
dayjs.extend(timezone);
const TIMEZONE = 'Asia/Jakarta';
const authStore = useAuthStore();
const MAX_FILE_SIZE_MB = 2;
const selectedClass = ref(null);
const selectedCourse = ref(null);
const previewImageUrl = ref(null);
const showPreviewDialog = ref(false);


// Quizz variables
const selectedFile = ref(null);
const quizzes = ref([]);
const showQuizDialog = ref(false);
const quizzesStore = quizzesData();
const quizForm = ref({
  study_material: '',
  description: '',
  total_question: 1,
  duration: 30,
  strict: false,
  start: null,
  end: null
});
const currentPhotoUrl = ref(null);
const isQuizFormValid = computed(() => {
  console.log(quizForm.value);
  const q = quizForm.value;
  return q.study_material && q.description && q.total_question > 0 && q.duration > 0 && q.start && q.end;
});
const previewQuizImageUrl = ref(null);
// End of quizz variables

// Question variables
const selectedQuestionFiles = ref({});
const showQuestionDialog = ref(false);
const questions = ref([]);
const currentQuestionIndex = ref(0);
const isLastQuestion = computed(() => currentQuestionIndex.value === questions.value.length - 1);
// End of quizz variables

// Option variables
const selectedOptionFiles = ref({});
const optionImageInput = ref([]);
// End of option variables

onMounted(async () => {
  try {
    await authStore.fetchUser();
    await quizzesStore.fetchActiveQuizzes(authStore.user.user_id);
    quizzes.value = quizzesStore.activeQuizzes;
    if (!classStore.classes) await classStore.fetchClasses();
    if (!courseStore.courses) await courseStore.fetchCourses();
    console.log(quizzes.value);
    console.log(authStore.user);
  } catch (error) {

  }
});

// Helper functions
const getPhotoUrl = (photoPath) => {
  console.log(photoPath);
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};
// Function to submit the quiz
async function submitQuizz() {
  if (!isStartDateValid()) {
    toast.add({
      severity: 'warn',
      summary: 'Tanggal mulai tidak valid',
      detail: 'Tanggal & jam mulai harus lebih dari waktu saat ini.',
      life: 3000
    });
    return;
  }
  if (!isEndDateValid()) {
    toast.add({
      severity: 'warn',
      summary: 'Tanggal selesai tidak valid',
      detail: 'Tanggal & jam selesai minimal 10 menit lebih lama dari durasi.',
      life: 3000
    });
    return;
  }
  try {
    await authStore.fetchUser();
  } catch (error) {
    console.log(error)
  }
  const formData = new FormData();
  const fields = [
    "study_material", "description",
    "duration", "strict", "total_question"
  ];
  const authUser = ["teacher_id", "created_by", "updated_by"];
  const quizz = { ...quizForm.value };
  fields.forEach((field) => {
    formData.append(field, quizz[field]);
  });
  authUser.forEach((field) => {
    formData.append(field, authStore.user.user_id);
  });
  formData.append("updated_by_role", authStore.user.role);
  formData.append("start", trimSeconds(quizz.start).toISOString());
  formData.append("end", trimSeconds(quizz.end).toISOString());
  formData.append("courses_id", selectedCourse.value);
  formData.append("class_id", selectedClass.value);
  if (selectedFile.value) {
    formData.append("quiz_image", selectedFile.value)
  }

  // Siapkan nested questions
  const questionsData = questions.value.map((q, qIndex) => {
    // Gambar soal
    let questionImageKey = null;
    const soalFile = selectedQuestionFiles.value[qIndex];
    console.log("Dari Soal", soalFile);
    if (soalFile) {
      questionImageKey = `question_image_${qIndex}`;
      formData.append(questionImageKey, soalFile);
    }


    // Siapkan opsi
    const optionsData = q.options.map((opt, oIndex) => {
      let optionImageKey = null;
      const opsiFile = selectedOptionFiles.value[qIndex]?.[oIndex];
      console.log("Dari Opsi", opsiFile);
      if (opsiFile) {
        optionImageKey = `option_image_${qIndex}_${oIndex}`;
        formData.append(optionImageKey, opsiFile);
      }

      return {
        option_text: opt.option_text,
        is_correct: opt.is_correct,
        image: optionImageKey // atau null
      };
    });

    return {
      question_text: q.question_text,
      image: questionImageKey,
      point: q.point,
      options: optionsData
    };
  });

  // Kirim array questions sebagai string JSON
  formData.append("questions", JSON.stringify(questionsData));

  // Kirim ke backend
  try {
    console.log(formData);
    const response = await axios.post("/api/quizz", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    console.log("Berhasil:", response.data);
    toast.add({
      severity: 'success',
      summary: 'Sukses',
      detail: response?.data?.message || 'Kuis berhasil dibuat',
      life: 3000,
    });
    quizForm.value = {
      study_material: '',
      description: '',
      duration: 30,
      strict: false,
      total_question: 1,
      start: '',
      end: ''
    };
    selectedFile.value = null;
    selectedQuestionFiles.value = {};
    selectedOptionFiles.value = {};
    questions.value = [];
    selectedClass.value = null;
    selectedCourse.value = null;
    currentPhotoUrl.value = null;
    await quizzesStore.fetchActiveQuizzes(authStore.user.user_id);
    showQuestionDialog.value = false;
  } catch (error) {
    console.error("Gagal:", error.response?.data || error.message);
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Gagal membuat kuis',
      life: 3000,
    });
  }
}

// Function for quizz
function onFileChangeAdvanced(event) {
  const file = event.files?.[0];
  if (file) {
    console.log("File dipilih:", file);
    selectedFile.value = file;
    previewQuizImageUrl.value = URL.createObjectURL(file);
  }
}
function validateQuestion(qIndex) {
  const q = questions.value[qIndex];

  // ✅ Validasi soal
  const hasText = q.question_text && q.question_text.trim() !== "";
  const hasImage = !!selectedQuestionFiles.value[qIndex];
  if (!hasText && !hasImage) {
    toast.add({
      severity: "warn",
      summary: "Soal belum lengkap",
      detail: `Soal nomor ${qIndex + 1} harus punya teks atau gambar.`,
      life: 3000
    });
    return false;
  }

  // ✅ Validasi opsi
  let hasCorrect = false;
  for (let oIndex = 0; oIndex < q.options.length; oIndex++) {
    const opt = q.options[oIndex];
    const hasOptText = opt.option_text && opt.option_text.trim() !== "";
    const hasOptImage = !!selectedOptionFiles.value[qIndex]?.[oIndex];

    if (!hasOptText && !hasOptImage) {
      toast.add({
        severity: "warn",
        summary: "Pilihan belum lengkap",
        detail: `Pilihan nomor ${oIndex + 1} di soal ${qIndex + 1} harus punya teks atau gambar.`,
        life: 3000
      });
      return false;
    }

    if (opt.is_correct) {
      hasCorrect = true;
    }
  }

  if (!hasCorrect) {
    toast.add({
      severity: "warn",
      summary: "Jawaban benar belum dipilih",
      detail: `Soal nomor ${qIndex + 1} harus punya minimal 1 jawaban benar.`,
      life: 3000
    });
    return false;
  }

  return true;
}
function trimSeconds(date) {
  return dayjs(date).second(0).millisecond(0);
}
function isEndDateValid() {
  if (!quizForm.value.start || !quizForm.value.end) return false;
  const start = dayjs(quizForm.value.start).tz(TIMEZONE);
  const end = dayjs(quizForm.value.end).tz(TIMEZONE);
  const duration = quizForm.value.duration || 30; // Default 30 menit jika tidak diisi
  // Cek apakah end lebih dari 30 menit setelah start
  return end.isAfter(start.add(duration + 10, 'minute'));
}

function isStartDateValid() {
  if (!quizForm.value.start) return false;
  // Bandingkan dengan waktu sekarang (dalam timezone Asia/Jakarta)
  const now = dayjs().tz(TIMEZONE);
  const start = dayjs(quizForm.value.start).tz(TIMEZONE);
  return start.isAfter(now);
}

function toggleShowQuizzDialog() {
  showQuizDialog.value = !showQuizDialog.value;
}


function removeQuizPhoto() {
  if (selectedFile.value) {
    console.log("Menghapus foto kuis");
    delete selectedFile.value;
    previewQuizImageUrl.value = null;
  }
}
// End of quizz functions

// Function for question
function removeQuestionPhoto(index) {
  delete selectedQuestionFiles.value[index];
  console.log("foto dihapus", selectedQuestionFiles.value);
}

function removeCurrentQuestion() {
  if (questions.value.length > 1) {
    const removedIndex = currentQuestionIndex.value;
    questions.value.splice(removedIndex, 1);

    if (selectedQuestionFiles.value[removedIndex]) {
      delete selectedQuestionFiles.value[removedIndex].file;
      delete selectedQuestionFiles.value[removedIndex];
    }
    if (selectedOptionFiles.value[removedIndex]) {
      delete selectedOptionFiles.value[removedIndex];
    }

    const newQuestionFiles = {};
    const newOptionFiles = {};
    questions.value.forEach((_, idx) => {
      if (selectedQuestionFiles.value[idx >= removedIndex ? idx + 1 : idx]) {
        newQuestionFiles[idx] = selectedQuestionFiles.value[idx >= removedIndex ? idx + 1 : idx];
      }
      if (selectedOptionFiles.value[idx >= removedIndex ? idx + 1 : idx]) {
        newOptionFiles[idx] = selectedOptionFiles.value[idx >= removedIndex ? idx + 1 : idx];
      }
    });
    selectedQuestionFiles.value = newQuestionFiles;
    selectedOptionFiles.value = newOptionFiles;

    if (currentQuestionIndex.value >= questions.value.length) {
      currentQuestionIndex.value = questions.value.length - 1;
    }
    quizForm.value.total_question -= 1;

    questions.value.forEach(q => {
      q.point = null;
    });
  } else {
    toast.add({
      severity: 'warn',
      summary: 'Minimal 1 soal diperlukan',
      detail: 'Kuis harus memiliki minimal 1 soal.',
      life: 2000
    });
  }
}

function addNewQuestion() {
  questions.value.push({
    question_text: '',
    point: null,
    options: [
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false }
    ]
  });
  quizForm.value.total_question += 1; // Tambah total soal
  questions.value.forEach(q => {
    q.point = null;
  });
  currentQuestionIndex.value = questions.value.length - 1; // Pindah ke soal baru
}
function onQuestionPhotoSelectedManual(event, index) {
  const file = event.target.files?.[0];
  if (file) {
    selectedQuestionFiles.value[index] = file;
    event.target.value = "";
  }
  console.log("foto dipilih", file);
}
function previewQuestionPhoto(index) {
  const file = selectedQuestionFiles.value[index];
  if (file) {
    previewImageUrl.value = URL.createObjectURL(file);
    showPreviewDialog.value = true;
  }
  console.log("foto dipreview", file);
}

function proceedToQuestions() {
  if (!isStartDateValid()) {
    toast.add({
      severity: 'warn',
      summary: 'Tanggal mulai tidak valid',
      detail: 'Tanggal & jam mulai harus lebih dari waktu saat ini.',
      life: 3000
    });
    return;
  }
  if (!isEndDateValid()) {
    toast.add({
      severity: 'warn',
      summary: 'Tanggal selesai tidak valid',
      detail: 'Tanggal & jam selesai minimal 10 menit lebih lama dari durasi.',
      life: 3000
    });
    return;
  }

  // Update jumlah soal tanpa menghapus soal yang sudah diisi
  const currentLength = questions.value.length;
  const targetLength = quizForm.value.total_question;

  if (currentLength < targetLength) {
    // Tambah soal baru
    for (let i = currentLength; i < targetLength; i++) {
      questions.value.push({
        question_text: '',
        point: null,
        options: [
          { option_text: '', is_correct: false },
          { option_text: '', is_correct: false },
          { option_text: '', is_correct: false },
          { option_text: '', is_correct: false }
        ]
      });
    }
  } else if (currentLength > targetLength) {
    // Hapus soal dari belakang
    questions.value.splice(targetLength, currentLength - targetLength);
    // Hapus file gambar terkait soal & opsi yang dihapus
    for (let i = targetLength; i < currentLength; i++) {
      delete selectedQuestionFiles.value[i];
      delete selectedOptionFiles.value[i];
    }
  }

  // Pastikan file gambar untuk setiap soal & opsi tetap sinkron
  for (let i = 0; i < questions.value.length; i++) {
    if (!selectedQuestionFiles.value[i]) selectedQuestionFiles.value[i] = null;
    if (!selectedOptionFiles.value[i]) selectedOptionFiles.value[i] = [];
    for (let j = 0; j < questions.value[i].options.length; j++) {
      if (!selectedOptionFiles.value[i][j]) selectedOptionFiles.value[i][j] = null;
    }
  }

  showQuizDialog.value = false;
  showQuestionDialog.value = true;
  currentQuestionIndex.value = 0;
}
function nextQuestion() {
  if (!validateQuestion(currentQuestionIndex.value)) {
    return; // stop kalau gagal validasi
  }
  if (currentQuestionIndex.value < questions.value.length - 1) {
    currentQuestionIndex.value++;
  }
}

function prevQuestion() {
  if (currentQuestionIndex.value > 0) {
    currentQuestionIndex.value--;
  }
}
// End of question functions

// Function for option
function removeOptionPhoto(qIdx, idx) {
  if (selectedOptionFiles.value[qIdx]) selectedOptionFiles.value[qIdx][idx] = null;
  console.log("foto dihapus", selectedOptionFiles.value[qIdx][idx])
}

function onOptionPhotoSelectedManual(event, idx) {
  const files = event.target.files?.[0];
  const qIdx = currentQuestionIndex.value;
  if (!selectedOptionFiles.value[qIdx]) selectedOptionFiles.value[qIdx] = [];
  if (files) {
    selectedOptionFiles.value[qIdx][idx] = files;
    event.target.value = "";
  }
  console.log("foto dipilih", selectedOptionFiles.value[qIdx][idx]);
}

function previewOptionPhoto(qIdx, idx) {
  const file = selectedOptionFiles.value[qIdx]?.[idx];
  if (file) {
    previewImageUrl.value = URL.createObjectURL(file);
    showPreviewDialog.value = true;
  }
  console.log("foto pilihan dipreview", file);
}


function addOptionToCurrentQuestion() {
  const options = questions.value[currentQuestionIndex.value].options;
  if (options.length < 6) {
    options.push({ option_text: '', is_correct: false });
  } else {
    toast.add({ severity: 'warn', summary: 'Maksimal 6 pilihan', life: 2000 });
  }
}
function removeOptionFromCurrentQuestion(qIndex, oIndex) {
  const options = questions.value[qIndex].options;
  if (options.length > 2) {
    options.splice(oIndex, 1);
    selectedOptionFiles.value[qIndex].splice(oIndex, 1);
  } else {
    toast.add({ severity: 'warn', summary: 'Minimal 2 pilihan diperlukan', life: 2000 });
  }
}
// End of option functions

function formatDate(dateStr) {
  return dateStr
    ? dayjs.utc(dateStr).tz(TIMEZONE).format('DD/MM/YYYY HH:mm')
    : '-';
}

</script>

<template>
  <div class="mb-4">
    <Button label="Buat Kuis Baru" icon="pi pi-plus" @click="toggleShowQuizzDialog()" />
  </div>
  <div class="min-h-screen p-4 bg-white dark:bg-gray-900 rounded-lg shadow-md">
    <p class="text-lg  mb-6 text-gray-600 dark:text-gray-100">Total Kuis Aktif : {{ quizzes.length ? quizzes.length : 0
      }}
    </p>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card v-for="quiz in quizzes" :key="quiz.id" class="w-full overflow-hidden">
        <template #header>
          <div class="h-[200px] w-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
            <img v-if="quiz.image" :src="getPhotoUrl(quiz.image)" alt="Quiz Photo"
              class="max-h-full max-w-full object-contain" />
            <span v-else class="text-gray-400 dark:text-gray-500 text-sm">
              {{ quiz.coursesIdDetails.nama_mapel }}
            </span>
          </div>
        </template>
        <template #title>{{ quiz.study_material }}</template>
        <template #subtitle>{{ quiz.description }}</template>
        <template #content>
          <div class="flex-1 space-y-1">
            <p class="text-sm text-gray-500 dark:text-gray-400">
              <span class="font-medium">Mata Pelajaran:</span> {{ quiz.coursesIdDetails.nama_mapel }}
            </p>
            <p class="text-sm text-gray-500 dark:text-gray-400">
              <span class="font-medium">Kelas:</span> {{ quiz.classDetails.class_name }}
            </p>
            <p class="text-base text-gray-700 dark:text-gray-200">
              <span class="font-medium">Ketat : {{ quiz.strict ? '✅' : '⛔' }}</span>
            </p>
          </div>
        </template>
        <template #footer>
          <div class="space-y-2 mt-2">
            <!-- Baris 1: Status, Soal, Durasi -->
            <div class="flex justify-between text-base text-gray-900 dark:text-gray-100">
              <span>{{ quiz.is_active ? '✅ Aktif' : '⛔ Tidak Aktif' }}</span>
              <span>{{ quiz.total_question }} Soal</span>
              <span>{{ quiz.duration }} Menit</span>
            </div>
            <div class="text-base text-gray-800 dark:text-gray-200">
              Mulai: {{ formatDate(quiz.start) }}
            </div>
            <div class="text-base text-gray-800 dark:text-gray-200">
              Selesai: {{ formatDate(quiz.end) }}
            </div>
          </div>
        </template>
      </Card>
    </div>
  </div>

  <Dialog v-model:visible="showQuizDialog" modal header="Buat Kuis Baru" :style="{ width: '450px' }" class="mx-2">
    <div class="p-fluid space-y-3 p-2">
      <div class="flex items-start gap-2 mb-2">
        <label>Strict</label>
        <Checkbox v-model="quizForm.strict" :binary="true" />
      </div>
      <FloatLabel variant="on">
        <Select v-model="selectedClass" :options="classStore.classes" optionLabel="class_name" optionValue="id"
          class="w-full" id="class" />
        <label for="class">Kelas</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <Select v-model="selectedCourse" :options="courseStore.courses" optionLabel="nama_mapel" optionValue="kd_mapel"
          class="w-full" id="courses" />
        <label for="courses">Mata Pelajaran</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <InputText v-model="quizForm.study_material" id="materi" class="w-full" />
        <label for="materi">Materi</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <Textarea v-model="quizForm.description" id="description" autoResize rows="3" class="w-full" />
        <label for="description">Deskripsi</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <InputNumber v-model="quizForm.total_question" id="total_questions" :min="1" class="w-full" />
        <label for="total_questions">Total Soal</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <InputNumber v-model="quizForm.duration" id="duration" :min="1" class="w-full" />
        <label for="duration">Durasi (Menit)</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <DatePicker v-model="quizForm.start" showIcon showTime fluid iconDisplay="input" hourFormat="24" id="start"
          dateFormat="DD dd/mm/yy" class="w-full" />
        <label for="start">Tanggal & Jam Mulai</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <DatePicker v-model="quizForm.end" showIcon showTime fluid iconDisplay="input" hourFormat="24"
          dateFormat="DD dd/mm/yy" id="end" class="w-full" />
        <label for="end">Tanggal & Jam Selesai</label>
      </FloatLabel>
      <div class="card flex flex-col items-center gap-6">
        <label>Gambar</label>
        <FileUpload mode="basic" @select="onFileChangeAdvanced" accept="image/*" customUpload auto severity="secondary"
          :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024" chooseLabel="Pilih Gambar" class="p-button-outlined" />
        <div v-if="previewQuizImageUrl" class="flex flex-col items-center gap-3">
          <Button label="Hapus Gambar" icon="pi pi-trash" severity="danger" @click="removeQuizPhoto()" />
          <img :src="previewQuizImageUrl" alt="Image" class="shadow-md rounded-xl w-full sm:w-64"
            style="filter: grayscale(100%)" />
        </div>
      </div>
    </div>
    <template #footer>
      <Button label="Lanjut" icon="pi pi-arrow-right" @click="proceedToQuestions" :disabled="!isQuizFormValid" />
    </template>
  </Dialog>

  <Dialog v-model:visible="showQuestionDialog" modal header="Input Soal"
    :style="{ width: '500px', borderRadius: '12px' }" class="mx-2">
    <div v-if="questions.length" class="space-y-6">
      <div
        class="flex items-center justify-center mb-2 text-2xl font-bold text-primary-700 dark:text-primary-200 w-full">
        <strong>Soal {{ currentQuestionIndex + 1 }} dari {{ questions.length }}</strong>
      </div>
      <div class="flex justify-between items-center mb-4">
        <Button v-if="currentQuestionIndex === 0" label="Kembali ke Form Kuis" icon="pi pi-arrow-left"
          @click="showQuestionDialog = false; showQuizDialog = true" severity="secondary" class="rounded-lg" />
        <Button v-if="isLastQuestion" label="Tambah Soal" icon="pi pi-plus" @click="addNewQuestion"
          class="ml-2 rounded-lg" severity="success" />
        <Button label="Hapus Soal" icon="pi pi-trash" severity="danger" @click="removeCurrentQuestion"
          :disabled="questions.length <= 1" class="ml-2 rounded-lg" />
      </div>
      <div class="p-fluid space-y-4">
        <div class="flex items-stretch gap-3">
          <Textarea v-model="questions[currentQuestionIndex].question_text" placeholder="Teks soal" autoResize rows="3"
            class="w-full rounded-lg border-gray-300" />
          <div class="flex flex-col h-full justify-between gap-2">
            <input type="file" accept="image/*" :style="{ display: 'none' }" ref="questionImageInput"
              @change="(e) => onQuestionPhotoSelectedManual(e, currentQuestionIndex)" />
            <Button icon="pi pi-image" text aria-label="Upload Foto" @click="$refs.questionImageInput.click()"
              class="rounded-lg" />
            <Button v-if="selectedQuestionFiles[currentQuestionIndex]" icon="pi pi-times"
              class="p-button-danger p-button-text rounded-lg" @click="removeQuestionPhoto(currentQuestionIndex)"
              aria-label="Hapus Foto" />
            <Button v-if="selectedQuestionFiles[currentQuestionIndex]" icon="pi pi-info-circle"
              class="p-button-info p-button-text rounded-lg" @click="previewQuestionPhoto(currentQuestionIndex)"
              aria-label="Preview Foto" />
          </div>
        </div>
        <InputNumber v-model="questions[currentQuestionIndex].point" placeholder="Poin (opsional)"
          class="w-16 rounded-lg border-gray-300" />
        <div v-for="(option, idx) in questions[currentQuestionIndex].options" :key="idx"
          class="flex gap-3 items-center">
          <div class="w-full">
            <InputText v-model="option.option_text" placeholder="Pilihan jawaban"
              class="w-full rounded-lg border-gray-300" />
            <div class="flex flex-row gap-2 mt-2">
              <input type="file" accept="image/*" :style="{ display: 'none' }" :ref="el => optionImageInput[idx] = el"
                @change="(e) => onOptionPhotoSelectedManual(e, idx)" />
              <Button icon="pi pi-image" text aria-label="Upload Foto" @click="optionImageInput[idx]?.click()"
                class="rounded-lg" />
              <Button v-if="selectedOptionFiles[currentQuestionIndex]?.[idx]" icon="pi pi-times"
                class="p-button-danger p-button-text rounded-lg" @click="removeOptionPhoto(currentQuestionIndex, idx)"
                aria-label="Hapus Foto" />
              <Button v-if="selectedOptionFiles[currentQuestionIndex]?.[idx]" icon="pi pi-info-circle"
                class="p-button-info p-button-text rounded-lg" @click="previewOptionPhoto(currentQuestionIndex, idx)"
                aria-label="Preview Foto" />
              <Button icon="pi pi-trash" text @click="removeOptionFromCurrentQuestion(currentQuestionIndex, idx)"
                v-if="questions[currentQuestionIndex].options.length > 1" label="Hapus Pilihan" class="rounded-lg" />
            </div>
          </div>
          <Checkbox v-model="option.is_correct" :binary="true" class="ml-2" />
          <label class="ml-1 font-medium text-gray-600 dark:text-gray-300">Benar</label>
        </div>
        <Button label="Tambah Pilihan" icon="pi pi-plus" @click="addOptionToCurrentQuestion" text class="rounded-lg" />
      </div>
    </div>
    <template #footer>
      <Button label="Kembali" icon="pi pi-arrow-left" @click="prevQuestion" :disabled="currentQuestionIndex === 0" text
        class="rounded-lg" />
      <Button label="Lanjut" icon="pi pi-arrow-right" @click="nextQuestion" v-if="!isLastQuestion" class="rounded-lg" />
      <Button label="Simpan Kuis" icon="pi pi-save" @click="submitQuizz" v-else class="rounded-lg" />
    </template>
  </Dialog>

  <Dialog v-model:visible="showPreviewDialog" modal header="Preview Foto" :style="{ width: '350px' }">
    <img :src="previewImageUrl" alt="Preview" class="w-full h-auto" />
  </Dialog>
</template>
