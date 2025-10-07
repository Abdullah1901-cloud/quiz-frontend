<script setup>
import { useAuthStore } from '@/stores/auth';
import { quizzesData } from '@/stores/quizzes';
import { onMounted, ref, computed } from 'vue';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { classData } from '@/stores/classes';
import { coursesData } from '@/stores/courses';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from "primevue/useconfirm";
import axios from 'axios';

const confirm = useConfirm();
const photoQuizRemoved = ref(false);
const optionImageInput = ref([]);
const toast = useToast();
const classStore = classData();
const courseStore = coursesData();
const selectedFile = ref(null);
const selectedQuestionFiles = ref({});
const selectedOptionFiles = ref({});
const MAX_FILE_SIZE_MB = 2;
dayjs.extend(utc);
dayjs.extend(timezone);
const TIMEZONE = 'Asia/Jakarta';
const authStore = useAuthStore();
const currentPhotoUrl = ref(null);
const quizzesStore = quizzesData();
const quizzes = ref([]);
const showQuizDialog = ref(false);
const showQuestionDialog = ref(false);
const selectedClass = ref(null);
const selectedCourse = ref(null);
const quizForm = ref({
  id: null,
  study_material: '',
  description: '',
  total_question: 1,
  strict: false,
  duration: 30,
  start: null,
  end: null
});
const isQuizFormValid = computed(() => {
  const q = quizForm.value;
  return q.study_material && q.description && q.total_question > 0 && q.duration > 0 && q.start && q.end;
});

const questions = ref([]);
const currentQuestionIndex = ref(0);
const previewImageUrl = ref(null);
const showPreviewDialog = ref(false);
onMounted(async () => {
  try {
    await authStore.fetchUser();
    await quizzesStore.fetchFutureQuizzes(authStore.user.user_id);
    quizzes.value = quizzesStore.futureQuizzes;
    if (!classStore.classes) await classStore.fetchClasses();
    if (!courseStore.courses) await courseStore.fetchCourses();
    console.log(quizzes.value);
    console.log(authStore.user);
  } catch (error) {
    console.log("Error fetching quizzes:", error);
  }
});
const getPhotoUrl = (photoPath) => {
  console.log(photoPath);
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};
function isValidFileExtension(file) {
  const allowedExtensions = ['jpg', 'jpeg', 'png'];
  const fileExtension = file.name.split('.').pop().toLowerCase();
  return allowedExtensions.includes(fileExtension);
}
function isEndDateValid() {
  if (!quizForm.value.start || !quizForm.value.end) return false;
  const duration = quizForm.value.duration || 30; // Default to 30 minutes if not set
  const start = dayjs(quizForm.value.start).tz(TIMEZONE);
  const end = dayjs(quizForm.value.end).tz(TIMEZONE);
  // Cek apakah end lebih dari 30 menit setelah start
  return end.isAfter(start.add(duration + 10, 'minute'));
}
const previewQuestionPhoto = (index) => {
  const selected = selectedQuestionFiles.value[index];

  if (selected?.file) {
    previewImageUrl.value = URL.createObjectURL(selected.file);
  } else if (selected?.existingPath) {
    previewImageUrl.value = getPhotoUrl(selected.existingPath);
  }
  showPreviewDialog.value = true;
};


const previewOptionPhoto = (qIndex, oIndex) => {
  const selected = selectedOptionFiles.value[qIndex]?.[oIndex];

  if (selected?.file) {
    previewImageUrl.value = URL.createObjectURL(selected.file);
  } else if (selected?.existingPath) {
    previewImageUrl.value = getPhotoUrl(selected.existingPath);
  }
  showPreviewDialog.value = true;
};

function removeQuestionPhoto(qIndex) {
  if (selectedQuestionFiles.value[qIndex]?.existingPath) {
    selectedQuestionFiles.value[qIndex].removed = true;
    // Hapus properti file dan existingPath agar tombol tidak muncul
    delete selectedQuestionFiles.value[qIndex].file;
    delete selectedQuestionFiles.value[qIndex].existingPath;
    console.log("foto dihapus", selectedQuestionFiles.value[qIndex]);
  } else {
    delete selectedQuestionFiles.value[qIndex];
  }
}
function removeCurrentQuestion() {
  if (questions.value.length > 1) {
    const removedIndex = currentQuestionIndex.value;
    questions.value.splice(removedIndex, 1);

    // Hapus file gambar soal & opsi pada index yang dihapus
    if (selectedQuestionFiles.value[removedIndex]) {
      delete selectedQuestionFiles.value[removedIndex].file;
      delete selectedQuestionFiles.value[removedIndex].existingPath;
      delete selectedQuestionFiles.value[removedIndex];
    }
    if (selectedOptionFiles.value[removedIndex]) {
      delete selectedOptionFiles.value[removedIndex];
    }

    // Geser file gambar agar index sesuai dengan urutan soal baru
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
function removeQuizPhoto() {
  if (selectedFile.value?.existingPath) {
    photoQuizRemoved.value = true;
    // Hapus properti file dan existingPath agar tombol tidak muncul
    // delete selectedFile.value.file;
    delete selectedFile.value.existingPath;
    console.log("foto dihapus", selectedFile.value);
    currentPhotoUrl.value = null;
  } else {
    delete selectedFile.value;
    currentPhotoUrl.value = null;
  }
}

function removeOptionPhoto(qIndex, oIndex) {
  if (selectedOptionFiles.value[qIndex]?.[oIndex]?.existingPath) {
    selectedOptionFiles.value[qIndex][oIndex].removed = true;
    // Hapus properti file dan existingPath agar tombol tidak muncul
    delete selectedOptionFiles.value[qIndex][oIndex].file;
    delete selectedOptionFiles.value[qIndex][oIndex].existingPath;
  } else {
    delete selectedOptionFiles.value[qIndex][oIndex];
  }
}
function onQuestionPhotoSelectedManual(event, index) {
  const file = event.target.files?.[0];
  if (file) {
    selectedQuestionFiles.value[index] = { file }; // <-- selalu objek
  }
  console.log("foto dipilih", selectedQuestionFiles.value[index]);
}
function onOptionPhotoSelectedManual(event, idx) {
  const files = event.target.files?.[0];
  const qIdx = currentQuestionIndex.value;
  if (!selectedOptionFiles.value[qIdx]) selectedOptionFiles.value[qIdx] = [];
  if (files) {
    selectedOptionFiles.value[qIdx][idx] = { file: files }; // <-- assign sebagai objek
  }
  console.log("foto dipilih", selectedOptionFiles.value[qIdx][idx]);
}

function onFileChangeAdvanced(event) {
  const file = event.files?.[0];
  if (file) {
    selectedFile.value = { file }; // Selalu objek
    photoQuizRemoved.value = false; // Reset flag hapus
    currentPhotoUrl.value = URL.createObjectURL(file);
  }
}
function isStartDateValid() {
  if (!quizForm.value.start) return false;
  // Bandingkan dengan waktu sekarang (dalam timezone Asia/Jakarta)
  const now = dayjs().tz(TIMEZONE);
  const start = dayjs(quizForm.value.start).tz(TIMEZONE);
  return start.isAfter(now);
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
  const originalQuestions = [...quizzesStore.quizWithQuestions.questions];
  let totalQuestions = quizForm.value.total_question;

  if (totalQuestions === originalQuestions.length) {
    // Tidak berubah, biarkan point seperti semula
    questions.value = [...originalQuestions];
  } else {
    // Jika berubah, set semua point ke null
    questions.value = Array.from({ length: totalQuestions }, (_, i) => {
      return originalQuestions[i]
        ? { ...originalQuestions[i], point: null }
        : {
          question_text: '',
          point: null,
          options: [
            { option_text: '', is_correct: false },
            { option_text: '', is_correct: false },
            { option_text: '', is_correct: false },
            { option_text: '', is_correct: false }
          ]
        };
    });
  }

  showQuizDialog.value = false;
  showQuestionDialog.value = true;
  currentQuestionIndex.value = 0;
}

function nextQuestion() {
  if (currentQuestionIndex.value < questions.value.length - 1) {
    currentQuestionIndex.value++;
  }
}

function prevQuestion() {
  if (currentQuestionIndex.value > 0) {
    currentQuestionIndex.value--;
  }
}

function addOptionToCurrentQuestion() {
  const options = questions.value[currentQuestionIndex.value].options;
  if (options.length < 6) {
    options.push({ option_text: '', is_correct: false });
  } else {
    toast.add({ severity: 'warn', summary: 'Maksimal 6 pilihan', life: 2000 });
  }
}
function removeOptionFromCurrentQuestion(currentQuestionIndex, oIndex) {
  const qIndex = currentQuestionIndex;
  const options = questions.value[qIndex].options;
  if (options.length > 2) {
    options.splice(oIndex, 1);
    if (selectedOptionFiles.value[qIndex]?.[oIndex]?.existingPath) {
      selectedOptionFiles.value[qIndex][oIndex].removed = true;
    } else {
      selectedOptionFiles.value[qIndex].splice(oIndex, 1);
    }
  } else {
    toast.add({ severity: 'warn', summary: 'Minimal 2 pilihan diperlukan', life: 2000 });
  }
}
const isLastQuestion = computed(() => currentQuestionIndex.value === questions.value.length - 1);
function formatDate(dateStr) {
  return dateStr
    ? dayjs.utc(dateStr).tz(TIMEZONE).format('DD/MM/YYYY HH:mm')
    : '-';
}

async function handleQuizSubmit({ updateQuestions = false } = {}) {
  // Validasi tanggal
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

  // Jika hanya update quiz, cek perubahan jumlah soal
  if (!updateQuestions) {
    const originalQuestions = [...quizzesStore.quizWithQuestions?.questions];
    const originalTotal = originalQuestions.length;
    const currentTotal = quizForm.value.total_question;
    if (currentTotal !== originalTotal) {
      toast.add({
        severity: 'warn',
        summary: 'Total soal berubah',
        detail: 'Silakan sesuaikan isi soal terlebih dahulu.',
        life: 3000
      });
      proceedToQuestions();
      return;
    }
    questions.value = [...originalQuestions];
  }

  // Siapkan FormData
  const formData = new FormData();
  const fields = [
    "id", "study_material", "description",
    "duration", "strict", "total_question"
  ];
  const authUser = ["teacher_id", "created_by", "updated_by"];
  const quizz = { ...quizForm.value };
  fields.forEach((field) => formData.append(field, quizz[field]));
  authUser.forEach((field) => formData.append(field, authStore.user.user_id));
  formData.append("updated_by_role", authStore.user.role);
  formData.append("start", dayjs(quizz.start).toISOString());
  formData.append("end", dayjs(quizz.end).toISOString());
  formData.append("courses_id", selectedCourse.value);
  formData.append("class_id", selectedClass.value);
  if (selectedFile.value?.file) {
    formData.append('quiz_image', selectedFile.value.file);
  } else if (photoQuizRemoved.value) {
    formData.append('remove_quiz_image', true);
  }

  const questionsData = questions.value.map((q, qIndex) => ({
    id: q.id,
    question_text: q.question_text,
    point: q.point,
    remove_image: !selectedQuestionFiles.value[qIndex]?.file && !selectedQuestionFiles.value[qIndex]?.existingPath,
    options: q.options.map((opt, oIndex) => ({
      id: opt.id,
      option_text: opt.option_text,
      is_correct: opt.is_correct,
      remove_image: !selectedOptionFiles.value[qIndex]?.[oIndex]?.file && !selectedOptionFiles.value[qIndex]?.[oIndex]?.existingPath,
    }))
  }));

  formData.append('questions', JSON.stringify(questionsData));

  Object.entries(selectedQuestionFiles.value).forEach(([index, item]) => {
    if (item?.file) formData.append(`question_image_${index}`, item.file);
  });
  Object.entries(selectedOptionFiles.value).forEach(([qIndex, optionFiles]) => {
    Object.entries(optionFiles).forEach(([oIndex, item]) => {
      if (item?.file) formData.append(`option_image_${qIndex}_${oIndex}`, item.file);
    });
  });

  try {
    const id = quizForm.value.id;
    await axios.patch(`/quizz/update/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Kuis berhasil diperbarui', life: 3000 });
    await authStore.fetchUser();
    await quizzesStore.fetchFutureQuizzes(authStore.user.user_id);
    quizzes.value = quizzesStore.futureQuizzes;
    showQuizDialog.value = false;
    showQuestionDialog.value = false;
  } catch (err) {
    console.error(err);
    toast.add({ severity: 'error', summary: 'Gagal', detail: 'Gagal menyimpan perubahan kuis', life: 3000 });
  }
}

async function openEditQuiz(quiz) {
  try {
    await authStore.fetchUser(); // Ensure user is fetched
    await quizzesStore.fetchQuizWithQuestions(quiz.id);
    const quizData = { ...quizzesStore.quizWithQuestions };
    quizData.start = quizData.start ? new Date(quizData.start) : null;
    quizData.end = quizData.end ? new Date(quizData.end) : null;
    quizForm.value = quizData;

    questions.value = quizzesStore.quizWithQuestions?.questions;
    if (quiz.image) {
      selectedFile.value = { file: null, existingPath: quiz.image };
      currentPhotoUrl.value = getPhotoUrl(quiz.image);
    } else {
      selectedFile.value = null;
      currentPhotoUrl.value = null;
    }
    questions.value.forEach((q, qIndex) => {
      if (q.image) {
        selectedQuestionFiles.value[qIndex] = { file: null, existingPath: q.image };
      }

      q.options.forEach((opt, oIndex) => {
        if (!selectedOptionFiles.value[qIndex]) selectedOptionFiles.value[qIndex] = {};
        if (opt.image) {
          selectedOptionFiles.value[qIndex][oIndex] = { file: null, existingPath: opt.image };
        }
      });
    });

    selectedClass.value = quiz.class_id;
    selectedCourse.value = quiz.courses_id;
    showQuizDialog.value = true;
  } catch (err) {
    console.error(err);
    toast.add({ severity: 'error', summary: 'Error', detail: `Gagal membuat kuis |${err}|`, life: 3000 });
  }
}
const deleteQuizz = (quiz) => {
  confirm.require({
    message: 'Anda yakin ingin menghapus kuis??',
    header: 'Hapus Kuis',
    icon: 'pi pi-info-circle',
    rejectLabel: 'Batal',
    rejectProps: {
      label: 'Batal',
      severity: 'secondary',
      outlined: true
    },
    acceptProps: {
      label: 'Hapus',
      severity: 'danger'
    },
    accept: async () => {
      try {
        await authStore.fetchUser(); // Ensure user is fetched
        await quizzesStore.deleteQuizz(quiz.id);
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Kuis berhasil dihapus', life: 3000 });
        await quizzesStore.fetchFutureQuizzes(authStore.user.user_id);
        quizzes.value = quizzesStore.futureQuizzes;
      } catch (err) {
        console.error(err);
        toast.add({ severity: 'error', summary: 'Gagal', detail: `Gagal menghapus kuis |${err}|`, life: 3000 });
      }
    },
    reject: () => {
      toast.add({ severity: 'error', summary: 'Dibatalkan', detail: 'Anda membatalkan hapus kuis', life: 3000 });
    }
  });
}
</script>

<template>
  <div class="min-h-screen p-4 bg-white dark:bg-gray-900 rounded-lg shadow-md">
    <p class="text-lg  mb-6 text-gray-600 dark:text-gray-100">Total Kuis Yang Akan Datang : {{ quizzes.length }}</p>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card v-for="quiz in quizzes" :key="quiz.id" class="w-full overflow-hidden">
        <!-- HEADER GAMBAR / PLACEHOLDER -->
        <template #header>
          <div class="h-[200px] w-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
            <img v-if="quiz.image" :src="getPhotoUrl(quiz.image)" alt="Quiz Photo"
              class="max-h-full max-w-full object-contain" />
            <span v-else class="text-gray-400 dark:text-gray-500 text-sm">
              {{ quiz.coursesIdDetails.nama_mapel }}
            </span>
          </div>
        </template>

        <!-- JUDUL DAN SUBJUDUL -->
        <template #title>{{ quiz.study_material }}</template>
        <template #subtitle>{{ quiz.description }}</template>

        <!-- ISI UTAMA -->
        <template #content>
          <div class="flex-1 mt-1">
            <p class="text-base text-gray-700 dark:text-gray-200">
              <span class="font-medium">Mata Pelajaran:</span> {{ quiz.coursesIdDetails.nama_mapel }}
            </p>
            <p class="text-base text-gray-700 dark:text-gray-200">
              <span class="font-medium">Kelas:</span> {{ quiz.classDetails.class_name }}
            </p>
            <p class="text-base text-gray-700 dark:text-gray-200">
              <span class="font-medium">Ketat : {{ quiz.strict ? '✅' : '⛔' }}</span>
            </p>
          </div>
        </template>

        <!-- FOOTER -->
        <template #footer>
          <div class="space-y-2 mt-2">
            <!-- Baris 1: Status, Soal, Durasi -->
            <div class="flex justify-between text-base text-gray-900 dark:text-gray-100">
              <span>{{ quiz.is_active ? '✅ Aktif' : '⛔ Belum Aktif' }}</span>
              <span>{{ quiz.total_question }} Soal</span>
              <span>{{ quiz.duration }} Menit</span>
            </div>

            <!-- Baris 2 & 3: Tanggal -->
            <div class="text-base text-gray-800 dark:text-gray-200">
              Mulai: {{ formatDate(quiz.start) }}
            </div>
            <div class="text-base text-gray-800 dark:text-gray-200">
              Selesai: {{ formatDate(quiz.end) }}
            </div>

            <!-- Tombol -->
            <div class="flex gap-2">
              <Button label="Edit Kuis" class="w-full" @click="openEditQuiz(quiz)" />
            </div>
            <div class="flex gap-2">
              <Button label="Hapus Kuis" severity="danger" class="w-full" @click="deleteQuizz(quiz)" />
            </div>
          </div>
        </template>
      </Card>

    </div>
  </div>
  <Dialog v-model:visible="showQuizDialog" modal header="Edit Kuis" :style="{ width: '450px' }" class="mx-2">
    <div class="p-fluid space-y-3 p-2">
      <!-- Dropdown Kelas -->
      <div class="flex items-start gap-2 mb-2">
        <label>Strict</label>
        <Checkbox v-model="quizForm.strict" :binary="true" />
      </div>
      <FloatLabel variant="on">
        <Select v-model="selectedClass" :options="classStore.classes" optionLabel="class_name" optionValue="id"
          class="w-full" id="class" />
        <label for="class">Kelas</label>
      </FloatLabel>

      <!-- Dropdown Mata Pelajaran -->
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
      <div>
        <label>Foto</label>
        <div class="card flex flex-col items-center gap-6">
          <FileUpload name="foto" mode="basic" @select="onFileChangeAdvanced" accept="image/*" customUpload auto
            severity="secondary" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024" chooseLabel="Pilih Foto"
            class="p-button-outlined" />
          <div v-if="currentPhotoUrl" class="flex flex-col items-center gap-3">
            <Button label="Hapus Foto" icon="pi pi-trash" severity="danger" @click="removeQuizPhoto()" />
            <img :src="currentPhotoUrl" alt="Image" class="shadow-md rounded-xl w-full sm:w-64"
              style="filter: grayscale(100%)" />
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <Button label="Edit Kuis" icon="pi pi-arrow-right" @click="proceedToQuestions" :disabled="!isQuizFormValid" />
      <Button label="Simpan" icon="pi pi-save" @click="handleQuizSubmit()" :disabled="!isQuizFormValid" />
    </template>
  </Dialog>


  <!-- Dialog 2: Soal -->
  <Dialog v-model:visible="showQuestionDialog" modal header="Input Soal" :style="{ width: '450px' }" class="mx-2">
    <div v-if="questions.length">
      <div class="flex items-center justify-center mb-4 text-xl font-semibold text-gray-700 dark:text-gray-200 w-full">
        <strong>Soal {{ currentQuestionIndex + 1 }} dari {{ questions.length }}</strong>
      </div>
      <div class="mb-4 flex justify-between items-center">
        <Button v-if="currentQuestionIndex === 0" label="Kembali ke Form Kuis" icon="pi pi-arrow-left"
          @click="showQuestionDialog = false; showQuizDialog = true" severity="secondary" />
        <Button v-if="isLastQuestion" label="Tambah Soal" icon="pi pi-plus" @click="addNewQuestion" class="ml-2"
          severity="success" />
        <Button label="Hapus Soal" icon="pi pi-trash" severity="danger" @click="removeCurrentQuestion"
          :disabled="questions.length <= 1" class="ml-2" />
      </div>
      <div class="p-fluid space-y-3">
        <div class="flex items-stretch gap-2">
          <Textarea v-model="questions[currentQuestionIndex].question_text" placeholder="Teks soal" autoResize rows="3"
            class="w-full" />
          <!-- Upload & preview gambar soal -->
          <div class="flex flex-col h-full justify-between">
            <input type="file" accept="image/*" :style="{ display: 'none' }" ref="questionImageInput"
              @change="(e) => onQuestionPhotoSelectedManual(e, currentQuestionIndex)" />

            <Button icon="pi pi-image" text aria-label="Upload Foto" @click="$refs.questionImageInput.click()"
              class="h-1/3" />

            <!-- Tombol X jika ada file baru atau gambar lama -->
            <Button
              v-if="selectedQuestionFiles[currentQuestionIndex]?.file || selectedQuestionFiles[currentQuestionIndex]?.existingPath"
              icon="pi pi-times" class="p-button-danger p-button-text h-1/3"
              @click="removeQuestionPhoto(currentQuestionIndex)" aria-label="Hapus Foto" />

            <!-- Tombol Preview -->
            <Button
              v-if="selectedQuestionFiles[currentQuestionIndex]?.file || selectedQuestionFiles[currentQuestionIndex]?.existingPath"
              icon="pi pi-info-circle" class="p-button-info p-button-text h-1/3"
              @click="previewQuestionPhoto(currentQuestionIndex)" aria-label="Preview Foto" />
          </div>
        </div>
        <InputNumber v-model="questions[currentQuestionIndex].point" placeholder="Poin (opsional)" class="w-full" />
        <div v-for="(option, idx) in questions[currentQuestionIndex].options" :key="idx"
          class="flex gap-2 items-center">
          <div class="w-full">
            <InputText v-model="option.option_text" placeholder="Pilihan jawaban" class="flex-1 w-full" />
            <div class="flex flex-row">
              <!-- Hidden input file -->
              <input type="file" accept="image/*" :style="{ display: 'none' }" :ref="el => optionImageInput[idx] = el"
                @change="(e) => onOptionPhotoSelectedManual(e, idx)" />

              <!-- Upload -->
              <Button icon="pi pi-image" text aria-label="Upload Foto" @click="optionImageInput[idx]?.click()" />

              <!-- Tombol X (hapus gambar) -->
              <Button
                v-if="selectedOptionFiles[currentQuestionIndex]?.[idx]?.file || selectedOptionFiles[currentQuestionIndex]?.[idx]?.existingPath"
                icon="pi pi-times" class="p-button-danger p-button-text"
                @click="removeOptionPhoto(currentQuestionIndex, idx)" aria-label="Hapus Foto" />

              <!-- Tombol preview -->
              <Button
                v-if="selectedOptionFiles[currentQuestionIndex]?.[idx]?.file || selectedOptionFiles[currentQuestionIndex]?.[idx]?.existingPath"
                icon="pi pi-info-circle" class="p-button-info p-button-text"
                @click="previewOptionPhoto(currentQuestionIndex, idx)" aria-label="Preview Foto" />
            </div>

          </div>
          <Checkbox v-model="option.is_correct" :binary="true" />
          <label>Benar</label>
          <Button icon="pi pi-trash" class="p-button-danger p-button-text"
            @click="removeOptionFromCurrentQuestion(currentQuestionIndex, idx)"
            v-if="questions[currentQuestionIndex].options.length > 1" aria-label="Hapus Pilihan" />
        </div>
        <Button label="Tambah Pilihan" icon="pi pi-plus" @click="addOptionToCurrentQuestion" text />
      </div>
    </div>

    <template #footer>
      <Button label="Kembali" icon="pi pi-arrow-left" @click="prevQuestion" :disabled="currentQuestionIndex === 0"
        text />
      <Button label="Lanjut" icon="pi pi-arrow-right" @click="nextQuestion" v-if="!isLastQuestion" />
      <Button label="Simpan Kuis" icon="pi pi-save" @click="handleQuizSubmit({ updateQuestions: true })" v-else />
    </template>
  </Dialog>
  <!-- Dialog Preview Image -->
  <Dialog v-model:visible="showPreviewDialog" modal header="Preview Foto" :style="{ width: '350px' }">
    <img :src="previewImageUrl" alt="Preview" class="w-full h-auto" />
  </Dialog>
</template>
