<script setup>
import { useAuthStore } from '@/stores/auth';
import { quizzesData } from '@/stores/quizzes';
import { onMounted, ref, computed } from 'vue';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { useToast } from 'primevue/usetoast';
import { classData } from '@/stores/classes';
import { coursesData } from '@/stores/courses';
import axios from 'axios';
import { useConfirm } from "primevue/useconfirm";

dayjs.extend(utc);
dayjs.extend(timezone);
const TIMEZONE = 'Asia/Jakarta';

const confirm = useConfirm();
const courseStore = coursesData();
const classStore = classData();
const authStore = useAuthStore();
const quizzesStore = quizzesData();
const quizzes = ref([]);
const quizzSelected = ref(null);
const toast = useToast();
const selectedClass = ref(null);
const selectedCourses = ref(null);
const selectedFilterClass = ref(null);
const selectedFilterCourses = ref(null);
const showQuizDialog = ref(false);
const isEdit = ref(false);
const quizForm = ref({
  id: null,
  study_material: '',
  courses_id: '',
  description: '',
  total_question: 1,
  duration: 30,
  start: null,
  end: null
});
onMounted(async () => {
  try {
    await authStore.fetchUser();
    await quizzesStore.fetchPastQuizzes(authStore.user.user_id);
    quizzes.value = quizzesStore.pastQuizzes;
    if (!classStore.classes) await classStore.fetchClasses();
    if (!courseStore.courses) await courseStore.fetchCourses();
    console.log(quizzes.value);
  } catch (error) {
    console.log("Error fetching quizzes:", error);
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memuat data kuis', life: 3000 });
  }
});
const isQuizFormValid = computed(() => {
  const q = quizForm.value;
  return selectedClass.value && q.study_material && q.description && q.total_question > 0 && q.duration > 0 && q.start <= q.end && q.start && q.end;
});
const filterMode = ref('none'); // none, class, course
const searchKeyword = ref('');

const filteredQuizzes = computed(() => {
  let result = [...quizzes.value];

  // Filter berdasarkan mode
  if (selectedFilterClass.value) {
    result = result.filter(q => q.class_id === selectedFilterClass.value);
  }

  if (selectedFilterCourses.value) {
    result = result.filter(q => q.courses_id === selectedFilterCourses.value);
  }

  // Filter berdasarkan keyword study_material
  if (searchKeyword.value.trim() !== '') {
    const keyword = searchKeyword.value.toLowerCase();
    result = result.filter(q => q.study_material.toLowerCase().includes(keyword));
  }
  console.log('selectedClass', selectedFilterClass.value);
  console.log('selectedCourses', selectedFilterCourses.value);
  console.log('class_id from data', quizzes.value.map(q => q.class_id));
  console.log('courses_id from data', quizzes.value.map(q => q.courses_id));
  return result;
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
function openCloneQuizz(quizz) {
  isEdit.value = true;
  // selectedFile.value = null;
  quizForm.value = { ...quizz };
  quizForm.value.courses_id = quizz.coursesIdDetails.nama_mapel;
  // currentPhotoUrl.value = getPhotoUrl(student.foto);
  showQuizDialog.value = true;
}
async function cloneQuizz() {
  try {
    if (!selectedClass.value || !quizForm.value.start || !quizForm.value.end) {
      toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Harap lengkapi data', life: 3000 });
      return;
    }

    if (isEdit.value) {
      console.log("Cloning Quizz...");
      await quizzesStore.cloneQuizz(quizForm.value.id, {
        class_id: selectedClass.value,
        start: trimSeconds(quizForm.value.start).toISOString(),
        end: trimSeconds(quizForm.value.end).toISOString(),
        created_by: authStore.user.user_id,
        updated_by: authStore.user.user_id,
        updated_by_role: authStore.user.role
      });
    }
    const selectedClassObj = classStore.classes.find(cls => cls.id === selectedClass.value);
    const selectedClassName = selectedClassObj?.class_name || 'Kelas tidak ditemukan';
    toast.add({ severity: 'success', summary: 'Berhasil', detail: `Kuis Berhasil di Duplikat untuk kelas ${selectedClassName}`, life: 3000 });
    showQuizDialog.value = false;

  } catch (err) {
    console.error("Gagal simpan:", err);
    toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
  }
}

const clearFilter = () => {
  selectedClass.value = null
  selectedCourses.value = null
  searchKeyword.value = ''
}
const isFilterActive = computed(() => {
  return selectedClass.value || selectedCourses.value || searchKeyword.value?.trim()
})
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
        await quizzesStore.fetchPastQuizzes(authStore.user.user_id);
        quizzes.value = quizzesStore.pastQuizzes;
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
function trimSeconds(date) {
  return dayjs(date).second(0).millisecond(0);
}
</script>


<template>
  <div class="min-h-screen p-4 bg-white dark:bg-gray-900 rounded-lg shadow-md relative">
    <div class="flex items-start justify-between mb-4">
      <p class="text-lg  mb-4 text-gray-600 dark:text-gray-100">Total Kuis Tidak Aktif : {{ filteredQuizzes.length ?
        filteredQuizzes.length : 0
      }}
      </p>
      <Button icon="pi pi-filter" @click="$refs.filterPopover.toggle($event)" outlined />
      <Popover ref="filterPopover">
        <div class="flex flex-col gap-3 w-64">
          <!-- Filter Kelas -->
          <Select v-model="selectedFilterClass" :options="classStore.classes" optionLabel="class_name" optionValue="id"
            placeholder="Pilih Kelas" showClear class="w-full" />

          <!-- Filter Mapel -->
          <Select v-model="selectedFilterCourses" :options="courseStore.courses" optionLabel="nama_mapel"
            optionValue="kd_mapel" placeholder="Pilih Mapel" showClear class="w-full" />

          <!-- Search -->
          <InputText v-model="searchKeyword" placeholder="Cari Materi..." class="w-full" />

          <!-- Clear Filter -->
          <Button v-if="isFilterActive" label="Clear Filter" icon="pi pi-filter-slash" @click="clearFilter" outlined />
        </div>
      </Popover>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card v-for="quiz in filteredQuizzes" :key="quiz.id" class="w-full overflow-hidden">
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
          </div>
        </template>

        <!-- FOOTER -->
        <template #footer>
          <div class="space-y-2 mt-2">
            <!-- Baris 1: Status, Soal, Durasi -->
            <div class="flex justify-between text-base text-gray-900 dark:text-gray-100">
              <span>{{ quiz.is_active ? '✅ Aktif' : '⛔ Tidak Aktif' }}</span>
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
              <Button label="Duplikat Kuis" class="w-full" @click="openCloneQuizz(quiz)" />
            </div>
            <div class="flex gap-2">
              <Button label="Hapus Kuis" severity="danger" class="w-full" @click="deleteQuizz(quiz)" />
            </div>
          </div>
        </template>
      </Card>

    </div>
    <Dialog v-model:visible="showQuizDialog" modal header="Buat Kuis Baru" :style="{ width: '450px' }" class="mx-2">
      <div class="p-fluid space-y-3 p-2">
        <!-- Dropdown Kelas -->
        <FloatLabel variant="on">
          <Select v-model="selectedClass" :options="classStore.classes" optionLabel="class_name" optionValue="id"
            class="w-full" id="class" />
          <label for="class">Kelas</label>
        </FloatLabel>

        <!-- Dropdown Mata Pelajaran -->
        <FloatLabel variant="on">
          <InputText v-model="quizForm.courses_id" id="courses" class="w-full" :disabled="isEdit" />
          <label for="courses">Mata Pelajaran</label>
        </FloatLabel>
        <FloatLabel variant="on">
          <InputText v-model="quizForm.study_material" id="materi" class="w-full" :disabled="isEdit" />
          <label for="materi">Materi</label>
        </FloatLabel>
        <FloatLabel variant="on">
          <Textarea v-model="quizForm.description" id="description" autoResize rows="3" class="w-full"
            :disabled="isEdit" />
          <label for="description">Deskripsi</label>
        </FloatLabel>
        <FloatLabel variant="on">
          <InputNumber v-model="quizForm.total_question" id="total_questions" :min="1" class="w-full"
            :disabled="isEdit" />
          <label for="total_questions">Total Soal</label>
        </FloatLabel>
        <FloatLabel variant="on">
          <InputNumber v-model="quizForm.duration" id="duration" :min="1" class="w-full" :disabled="isEdit" />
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
      </div>

      <template #footer>
        <Button label="Lanjut" icon="pi pi-arrow-right" @click="cloneQuizz()" :disabled="!isQuizFormValid" />
      </template>
    </Dialog>
  </div>
</template>
