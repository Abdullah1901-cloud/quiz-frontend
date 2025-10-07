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
import { useConfirm } from "primevue/useconfirm";
import axios from 'axios';

dayjs.extend(utc);
dayjs.extend(timezone);
const TIMEZONE = 'Asia/Jakarta';

const confirm = useConfirm();
const courseStore = coursesData();
const classStore = classData();
const authStore = useAuthStore();
const quizzesStore = quizzesData();
const toast = useToast();

const quizzes = ref([]); // simpan data kuis
const dialogVisible = ref(false);
const selectedQuiz = ref(null); // quiz yang dipilih untuk dilihat hasilnya
const selectedFilterClass = ref(null);
const selectedFilterCourses = ref(null);
const searchKeyword = ref('');
onMounted(async () => {
    try {
        await authStore.fetchUser();
        await quizzesStore.fetchResultQuizzes();
        quizzes.value = quizzesStore.resultQuizzes?.quizzes || [];
        if (!classStore.classes) await classStore.fetchClasses();
        if (!courseStore.courses) await courseStore.fetchCourses();
        console.log(quizzes.value);
    } catch (error) {
        console.log("Error fetching quizzes:", error);
    }
});

// fungsi untuk buka dialog
const openDialog = (quiz) => {
    selectedQuiz.value = quiz;
    dialogVisible.value = true;
};

// format tanggal
const formatDate = (date) => {
    return dayjs.utc(date).tz(TIMEZONE).format('DD MMM YYYY HH:mm');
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
const clearFilter = () => {
    selectedFilterClass.value = null
    selectedFilterCourses.value = null
    searchKeyword.value = ''
}
const isFilterActive = computed(() => {
    return selectedFilterClass.value || selectedFilterCourses.value || searchKeyword.value?.trim()
})
const downloadQuizPdf = async () => {
    if (!selectedQuiz.value) return;

    try {
        const response = await quizzesStore.downloadPdf(selectedQuiz.value.study_material, selectedQuiz.value.teacher_name, selectedQuiz.value.class_name, selectedQuiz.value.courses_name, formatDate(selectedQuiz.value.start), selectedQuiz.value.student_list);

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute(
            'download',
            `Hasil_Kuis_${selectedQuiz.value.study_material}.pdf`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Gagal download PDF:', error);
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal download PDF', life: 3000 });
    }
};
</script>

<template>
    <div class="min-h-screen p-4 bg-white dark:bg-gray-900 rounded-lg shadow-md relative">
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


        <!-- Grid Card -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card v-for="quiz in filteredQuizzes" :key="quiz.quiz_id" class="shadow-md">
                <template #title>
                    {{ quiz.study_material }} - {{ quiz.class_name }}
                </template>
                <template #content>
                    <p class="text-sm mb-2">{{ quiz.description }}</p>
                    <p class="text-sm">Jumlah Soal: {{ quiz.total_questions }}</p>
                    <p class="text-sm">Jumlah Siswa: {{ quiz.total_students }}</p>
                    <p class="text-sm">Dibuat: {{ formatDate(quiz.created_at) }}</p>
                    <p class="text-sm mt-2 font-semibold">Rata-rata Nilai:
                        <span v-if="quiz.summary.average_score !== null">{{ quiz.summary.average_score }}</span>
                        <span v-else>-</span>
                    </p>
                </template>
                <template #footer>
                    <Button label="Lihat Hasil" icon="pi pi-external-link" @click="openDialog(quiz)"
                        class="p-button-sm" />
                </template>
            </Card>
        </div>

        <!-- Dialog -->
        <Dialog v-model:visible="dialogVisible"
            :header="selectedQuiz ? `Hasil Kuis: ${selectedQuiz.study_material} (${ selectedQuiz?.class_name || '-' })` : 'Hasil Kuis'"
            :style="{ width: '75vw' }" maximizable modal>
            <div class="mb-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                    <div class="flex flex-col gap-1">
                        <p><strong>Mapel:</strong> {{ selectedQuiz?.courses_name || '-' }}</p>
                        <p><strong>Jumlah Soal:</strong> {{ selectedQuiz?.total_questions || '-' }}</p>
                        <p><strong>Jumlah Siswa:</strong> {{ selectedQuiz?.total_students || '-' }}</p>
                    </div>
                    <div class="flex flex-col gap-1">
                        <p><strong>Rata-rata Nilai:</strong>
                            <span v-if="selectedQuiz?.summary?.average_score !== null">
                                {{ selectedQuiz.summary.average_score }}
                            </span>
                            <span v-else>-</span>
                        </p>
                        <p><strong>Mengerjakan:</strong> {{ selectedQuiz?.summary?.already_submitted || '-' }}</p>
                        <p><strong>Tidak Mengerjakan:</strong> {{ selectedQuiz?.summary?.not_doing || '-' }}</p>
                        
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 mt-4">
                    <div>
                        <p><strong>Waktu Mulai:</strong>
                            {{ selectedQuiz ? formatDate(selectedQuiz.start) : '-' }}
                        </p>
                    </div>
                    <div>
                        <p class="mb-0"><strong>Waktu Selesai:</strong>
                            {{ selectedQuiz ? formatDate(selectedQuiz.end) : '-' }}
                        </p>
                    </div>                    
                </div>
            </div>
            <DataTable :value="selectedQuiz?.student_list || []" scrollable scrollHeight="flex"
                tableStyle="min-width: 50rem">
                <Column field="student_name" header="Nama Siswa"></Column>
                <Column header="Status">
                    <template #body="{ data }">
                        {{ translateStatus(data.status) }}
                    </template>
                </Column>
                <Column header="Nilai">
                    <template #body="{ data }">
                        {{ data.score ?? '-' }}
                    </template>
                </Column>
                <Column header="Durasi Pengerjaan">
                    <template #body="{ data }">
                        {{ data.duration ?? '-' }}
                    </template>
                </Column>
            </DataTable>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <Button label="Download PDF" icon="pi pi-download" @click="downloadQuizPdf" severity="success" />
                    <Button label="Tutup" icon="pi pi-check" @click="dialogVisible = false" />
                </div>
            </template>
        </Dialog>
    </div>
</template>

<style scoped>
/* styling opsional */
</style>
