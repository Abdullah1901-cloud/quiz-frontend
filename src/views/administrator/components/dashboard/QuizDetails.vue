<template>
  <div class="flex flex-col md:flex-row gap-6">
    <div class="card h-full w-full">
      <div class="flex items-start justify-between mb-4">
        <p class="text-lg mb-4 text-gray-600 dark:text-gray-100">
          Total Kuis: {{ filteredQuizzes.length ?? 0 }}
        </p>
        <Button icon="pi pi-filter" @click="$refs.filterPopover.toggle($event)" outlined />
        <Popover ref="filterPopover">
          <div class="flex flex-col gap-3 w-64">
            <!-- Filter Kelas -->
            <Select v-model="selectedFilterClass" :options="classStore.classes" optionLabel="class_name"
              optionValue="id" placeholder="Pilih Kelas" showClear class="w-full" />
            <!-- Filter Guru -->
            <Select v-model="selectedFilterTeachers" :options="teachers.teachers" optionLabel="name"
              optionValue="user_id" placeholder="Pilih Guru" showClear class="w-full" />

            <!-- Filter Mapel -->
            <Select v-model="selectedFilterCourses" :options="courseStore.courses" optionLabel="nama_mapel"
              optionValue="kd_mapel" placeholder="Pilih Mapel" showClear class="w-full" />

            <!-- Search -->
            <InputText v-model="searchKeyword" placeholder="Cari Materi..." class="w-full" />

            <!-- Clear Filter -->
            <Button v-if="isFilterActive" label="Clear Filter" icon="pi pi-filter-slash" @click="clearFilter"
              outlined />
          </div>
        </Popover>
      </div>

      <!-- List Kuis -->
      <ul v-if="paginatedQuizzes.length" class="list-none p-0 m-0">
        <li v-for="(quiz, index) in paginatedQuizzes" :key="quiz.quiz_id"
          class="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <span class="text-surface-900 dark:text-surface-0 font-medium mr-2 mb-1 md:mb-0" @click="getChart(quiz)"
              style="cursor:pointer">
              {{ quiz.study_material }} ({{ quiz.courses_name }}) - {{ quiz.class_name }}
            </span>
          </div>
          <div class="mt-2 md:mt-0 flex items-center">
            <div class="bg-surface-300 dark:bg-surface-500 rounded-border overflow-hidden w-40 lg:w-24"
              style="height: 8px">
              <div class="bg-orange-500 h-full" :style="{ width: getCompletionPercent(quiz) + '%' }" />
            </div>
            <span class="text-orange-500 ml-4 font-medium">
              {{ getCompletionPercent(quiz) }}%
            </span>
          </div>
        </li>
      </ul>
      <div v-else class="text-center text-muted-color py-4">
        Tidak ada kuis yang dibuat.
      </div>
      <div v-if="totalPages > 1" class="flex justify-center items-center gap-2 mt-4">
        <button :disabled="currentPage === 1" @click="goToPage(currentPage - 1)" class="px-2 py-1 border rounded">
          Prev
        </button>
        <span>Halaman {{ currentPage }} dari {{ totalPages }}</span>
        <button :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)"
          class="px-2 py-1 border rounded">
          Next
        </button>
      </div>
    </div>
    <div class="card flex flex-col items-center justify-center w-full h-full">
      <div class="w-full max-w-md items-center justify-center flex">
        <p class="text-2xl md:text-4xl mb-4 text-gray-600 dark:text-gray-100 text-center w-full">
          {{ quizData?.study_material || 'Kuis' }}
        </p>
      </div>
      <Chart type="doughnut" :data="chartData" :options="chartOptions" class="w-full max-w-md" />
      <div class="w-full max-w-md items-center justify-center flex">
        <p class="text-lg mb-4 text-gray-500 dark:text-gray-300 text-center w-full">
          Total Siswa: {{ quizData?.total_students || 'Tidak Ada Siswa' }}
        </p>
      </div>
    </div>
  </div>
</template>
<script setup>
import { computed, ref, onMounted, watch } from "vue";
import { quizzesData } from "@/stores/quizzes";
import { teachersData } from "@/stores/teacher";
import { classData } from '@/stores/classes';
import { coursesData } from '@/stores/courses';

const currentPage = ref(1)
const pageSize = 10
const totalPages = computed(() => Math.ceil(filteredQuizzes.value.length / pageSize))
const chartData = ref();
const chartOptions = ref(null);
const courseStore = coursesData();
const classStore = classData();
const teachers = teachersData();
const quizzes = quizzesData();
const selectedFilterTeachers = ref(null);
const selectedFilterClass = ref(null);
const selectedFilterCourses = ref(null);
const searchKeyword = ref('');
const selectedQuiz = ref(null);
let quizData = null;

function getChart(quiz) {
  selectedQuiz.value = quiz;
  chartData.value = setChartData();
}

const setChartOptions = () => {
  const documentStyle = getComputedStyle(document.documentElement);
  const textColor = documentStyle.getPropertyValue('--p-text-color');

  return {
    plugins: {
      legend: {
        labels: {
          cutout: '60%',
          color: textColor
        }
      }
    }
  };
};
// Data kuis untuk halaman aktif
const paginatedQuizzes = computed(() =>
  filteredQuizzes.value.slice((currentPage.value - 1) * pageSize, currentPage.value * pageSize)
)

// Fungsi untuk pindah halaman
function goToPage(page) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}
// Hitung persentase siswa sudah mengerjakan
const getCompletionPercent = (quiz) => {
  const totalStudents = quiz.total_students || 0;
  const submitted = quiz.summary?.already_submitted || 0;
  return totalStudents > 0 ? Math.round((submitted / totalStudents) * 100) : 0;
};
const translateStatus = (status) => {
  switch (status) {
    case 'selesai':
      return 'Sudah Mengerjakan';
    case 'belum-mengerjakan':
      return 'Belum Mengerjakan';
    case 'sedang-mengerjakan':
      return 'Sedang Mengerjakan';
    case 'tidak-mengerjakan':
      return 'Tidak Mengerjakan';
    default:
      return status;
  }
};
const filteredQuizzes = computed(() => {
  let result = [...quizzes.allQuizzes || []];
  result = result.filter(q => q.total_students !== 0);
  // Filter berdasarkan mode
  if (selectedFilterClass.value) {
    result = result.filter(q => q.class_id === selectedFilterClass.value);
  }

  if (selectedFilterCourses.value) {
    result = result.filter(q => q.courses_id === selectedFilterCourses.value);
  }
  if (selectedFilterTeachers.value) {
    result = result.filter(q => q.teacher_id === selectedFilterTeachers.value);
  }

  // Filter berdasarkan keyword study_material
  if (searchKeyword.value.trim() !== '') {
    const keyword = searchKeyword.value.toLowerCase();
    result = result.filter(q => q.study_material.toLowerCase().includes(keyword));
  }
  console.log('selectedClass', selectedFilterClass.value);
  console.log('selectedCourses', selectedFilterCourses.value);
  // console.log('class_id from data', quizzes.allQuizzes.map(q => q.class_id));
  // console.log('courses_id from data', quizzes.allQuizzes.map(q => q.courses_id));
  return result;
});
const setChartData = () => {
  const documentStyle = getComputedStyle(document.body);
  // Pilih sumber data
  quizData = selectedQuiz.value && selectedQuiz.value.students !== 0
    ? selectedQuiz.value
    : (quizzes.allQuizzes || []).find(q => q.students !== 0);

  // Jika selectedQuiz tidak ada summary, ambil dari quizzes.allQuizzes[0]
  if (!quizData || !quizData.summary) {
    quizData = quizzes.allQuizzes && quizzes.allQuizzes.length > 0 ? quizzes.allQuizzes[0] : null;
  }

  // Jika tetap tidak ada quiz, return data kosong
  if (!quizData || !quizData.summary) {
    return {
      labels: ['Tidak Mengerjakan', 'Sudah Mengerjakan', 'Belum Mengerjakan', 'Sedang Mengerjakan'],
      datasets: [
        { data: [0, 0, 0, 0], backgroundColor: [], hoverBackgroundColor: [] }
      ]
    };
  }
  console.log('Quiz Data: ', quizData);
  return {
    labels: ['Tidak Mengerjakan', 'Sudah Mengerjakan', 'Belum Mengerjakan', 'Sedang Mengerjakan'],
    datasets: [
      {
        data: [
          quizData.summary.not_doing,
          quizData.summary.already_submitted,
          quizData.summary.not_started,
          quizData.summary.still_working
        ],
        backgroundColor: [
          documentStyle.getPropertyValue('--p-cyan-500'),
          documentStyle.getPropertyValue('--p-orange-500'),
          documentStyle.getPropertyValue('--p-gray-500'),
          documentStyle.getPropertyValue('--p-yellow-500')
        ],
        hoverBackgroundColor: [
          documentStyle.getPropertyValue('--p-cyan-400'),
          documentStyle.getPropertyValue('--p-orange-400'),
          documentStyle.getPropertyValue('--p-gray-400'),
          documentStyle.getPropertyValue('--p-yellow-400')
        ]
      }
    ]
  };

};
const clearFilter = () => {
  selectedFilterClass.value = null
  selectedFilterCourses.value = null
  selectedFilterTeachers.value = null
  searchKeyword.value = ''
}
const op = ref();
const popovers = ref([]);

const toggle = (event, index) => {
  popovers.value[index]?.toggle(event);
};
const isFilterActive = computed(() => {
  return selectedFilterClass.value || selectedFilterCourses.value || selectedFilterTeachers.value || searchKeyword.value?.trim()
})
onMounted(() => {
  chartData.value = setChartData();
  chartOptions.value = setChartOptions();
});
watch(
  () => quizzes.allQuizzes,
  () => {
    chartData.value = setChartData();
  },
  { immediate: true }
);
</script>