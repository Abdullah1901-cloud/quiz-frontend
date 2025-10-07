<script setup>
import axios from 'axios';
import { onMounted, ref, computed, watch } from 'vue';
import { useLayout } from '@/layout/composables/layout'
import { useAuthStore } from '@/stores/auth';
import { useToast } from 'primevue/usetoast';
import { useUiStore } from '@/stores/ui';
import { studentsData } from '@/stores/student';
import { FilterMatchMode } from '@primevue/core/api';
import { coursesData } from '@/stores/courses';
import {
    Chart as ChartJS,
    BarElement,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
} from 'chart.js';

// register plugin agar tooltip aktif
ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);


const { getPrimary, getSurface, isDarkTheme } = useLayout();
const studentStore = studentsData();
const students = ref([]);
const courses = ref([]);
const courseStore = coursesData();
const selectedStudent = ref(null);
const openStudentDialog = ref(false);
const toast = useToast();
const authStore = useAuthStore();
const uiStore = useUiStore();
const studentsProgres = ref({ result: [] }); // default biar tidak undefined
const studentProgress = ref(null);
const page = ref(0); // halaman sekarang
const pageSize = ref(10); // jumlah siswa per halaman
const coursePage = ref(0);
const coursePageSize = ref(10);
const setStatusSiswaOptions = ref();
const setDistributionDataOptions = ref();
const setChartOptions = ref();
const setRadarOptions = ref();
const setStatusStudentChartOptions = ref();
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const selectedCourse = ref(null); // nama_mapel yang dipilih
const availableCourses = computed(() => {
    if (!studentProgress.value) return [];
    const all = studentProgress.value.attempts.map(a => a.nama_mapel);
    return [...new Set(all.filter(Boolean))]; // ambil unik dan hilangkan null
});
onMounted(async () => {
    try {
        console.log('Versi Chart.js:', ChartJS.version);
        await authStore.fetchUser();
        await studentStore.fetchStudents();
        students.value = studentStore.students;
        await courseStore.fetchCourses();
        courses.value = courseStore.courses;
        const response = await axios.get('/students-progress', {
            withCredentials: true
        });
        studentsProgres.value = response.data;
        setColorOptions();
    } catch (error) {
        console.error(error);
    }
});
function setColorOptions() {
    const documentStyle = getComputedStyle(document.documentElement);
    const textColor = documentStyle.getPropertyValue('--p-text-color');
    const textColorSecondary = documentStyle.getPropertyValue('--p-text-muted-color');
    const surfaceBorder = documentStyle.getPropertyValue('--p-content-border-color');
    setStatusStudentChartOptions.value = {
        plugins: {
            legend: {
                labels: {
                    cutout: '60%',
                    color: textColor
                }
            }
        }
    };
    setRadarOptions.value = {
        stacked: false,
        maintainAspectRatio: false,
        aspectRatio: 0.6,
        plugins: {
            legend: {
                labels: {
                    color: textColor
                }
            },
            tooltip: {
                enabled: true,
                callbacks: {
                    title: function (context) {
                        // Nama mapel
                        return context[0].label;
                    },
                    label: function (context) {
                        const dataset = context.dataset;
                        const index = context.dataIndex;
                        const score = context.formattedValue;
                        const material = dataset.studyMaterials?.[index] || '-';
                        return [
                            `Nilai: ${score}`,
                            `Materi: ${material}`
                        ];
                    }
                }
            }
        },
        scales: {
            x: {
                ticks: {
                    color: textColorSecondary,
                    maxRotation: 60, // sudut maksimum rotasi
                    minRotation: 45, // sudut minimum rotasi
                    autoSkip: true,  // lewati sebagian label bila terlalu rapat
                    maxTicksLimit: 10 // batasi jumlah label yang tampil
                },
                grid: {
                    color: surfaceBorder
                }
            },
            y: {
                type: 'linear',
                display: true,
                position: 'left',
                ticks: {
                    color: textColorSecondary
                },
                grid: {
                    color: surfaceBorder
                }
            },
        }
    }
    setStatusSiswaOptions.value = {
        maintainAspectRatio: false,
        aspectRatio: 0.8,
        plugins: {
            legend: {
                labels: { color: textColor },
            },
            tooltip: {
                enabled: true,
                callbacks: {
                    title: function (context) {
                        const index = context[0].dataIndex;
                        const student = paginatedStudents.value[index];
                        return student ? student.name : context[0].label;
                    },
                    label: function (context) {
                        const dataset = context.dataset;
                        return `${dataset.label}: ${context.formattedValue}`;
                    },
                },
            },
        },
        indexAxis: 'y',
        scales: {
            x: {
                ticks: {
                    color: textColorSecondary,
                    font: { weight: 500 },
                },
                grid: { display: false, drawBorder: false },
            },
            y: {
                ticks: { color: textColorSecondary },
                grid: { color: surfaceBorder, drawBorder: false },
            },
        },
    };
    setDistributionDataOptions.value = {
        maintainAspectRatio: false,
        // aspectRatio: 0.8,
        plugins: {
            tooltips: {
                mode: 'index',
                intersect: false
            },
            legend: {
                labels: {
                    color: textColor
                }
            }
        },
        scales: {
            x: {
                stacked: true,
                ticks: {
                    color: textColorSecondary
                },
                grid: {
                    color: surfaceBorder
                }
            },
            y: {
                stacked: true,
                ticks: {
                    color: textColorSecondary
                },
                grid: {
                    color: surfaceBorder
                }
            }
        }
    };
    setChartOptions.value = {
        maintainAspectRatio: false,
        // aspectRatio: 0.6,
        plugins: {
            legend: {
                labels: {
                    color: textColor
                }
            }
        },
        scales: {
            x: {
                ticks: {
                    color: textColorSecondary
                },
                grid: {
                    color: surfaceBorder
                }
            },
            y: {
                ticks: {
                    color: textColorSecondary
                },
                grid: {
                    color: surfaceBorder
                }
            }
        }
    };
}
watch([getPrimary, getSurface, isDarkTheme], () => { setColorOptions(); }, { immediate: true });
watch(selectedCourse, () => coursePage.value = 0);
const onRowSelect = async (event) => {
    const student = event.data;
    selectedStudent.value = student;

    try {
        const response = await axios.get(`/student-progress/${student.user_id}`, {
            withCredentials: true
        });
        studentProgress.value = response.data;
    } catch (err) {
        console.error(err);
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memuat progress siswa', life: 3000 });
    }

    openStudentDialog.value = false;
};
const weeklyChartData = computed(() => {
    if (!studentProgress.value) return { labels: [], datasets: [] };
    const labels = studentProgress.value.weeklyStats.map(w => w.week);

    return {
        labels,
        datasets: [
            {
                type: 'bar',
                label: 'Jumlah Kuis',
                backgroundColor: '#42A5F5',
                tension: 0.4,
                fill: false,
                data: studentProgress.value.weeklyStats.map(w => w.count)
            },
            {
                type: 'line',
                label: 'Rata-rata Nilai',
                borderColor: '#66BB6A',
                backgroundColor: 'rgba(102,187,106,0.2)',
                fill: false,
                tension: 0.4,
                data: studentProgress.value.weeklyStats.map(w => w.avg)
            }
        ]
    };
});
const statusStudentChartData = computed(() => {
    if (!studentProgress.value) return { labels: [], datasets: [] };
    const labels = ['Tidak Mengerjakan', 'Selesai', 'Belum Dimulai']
    const documentStyle = getComputedStyle(document.body);

    return {
        labels,
        datasets: [
            {
                backgroundColor: ['#F44336',
                    '#4CAF50',
                    '#FFC107'],
                hoverBackgroundColor: [documentStyle.getPropertyValue('--p-red-400'), documentStyle.getPropertyValue('--p-green-400'), documentStyle.getPropertyValue('--p-yellow-400')],
                data: studentProgress.value.status
            },
        ]
    };
});

const monthlyChartData = computed(() => {
    if (!studentProgress.value) return { labels: [], datasets: [] };
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    return {
        labels,
        datasets: [
            {
                type: 'bar',
                label: 'Jumlah Kuis',
                backgroundColor: '#42A5F5',
                data: studentProgress.value.monthlyStats.map(m => m.count)
            },
            {
                type: 'line',
                label: 'Rata-rata Nilai',
                borderColor: '#FFA726',
                backgroundColor: 'rgba(255,167,38,0.2)',
                fill: true,
                data: studentProgress.value.monthlyStats.map(m => m.avg)
            }
        ]
    };
});

const courseChartData = computed(() => {
    const documentStyle = getComputedStyle(document.documentElement);

    // 🔹 Pastikan data aman
    if (!studentProgress.value || !studentProgress.value.attempts) {
        return { labels: [], datasets: [] };
    }

    // 🔹 Filter berdasarkan mapel yang dipilih
    const filteredAttempts = studentProgress.value?.attempts
        ?.filter(a => {
            const byCourse = selectedCourse.value
                ? a.nama_mapel === selectedCourse.value
                : true;
            const byStatus = a.status === 'selesai';
            return byCourse && byStatus;
        }) || [];

    // 🔹 Pagination
    const start = coursePage.value * coursePageSize.value;
    const end = start + coursePageSize.value;
    const paginatedAttempts = filteredAttempts.slice(start, end);

    const labels = paginatedAttempts.map(a => {
        const startDate = a.quiz?.start ? new Date(a.quiz.start) : null;
        return startDate
            ? startDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
            : 'Tidak Diketahui';
    });

    const studyMaterials = paginatedAttempts.map(a => a.study_material);

    return {
        labels,
        datasets: [
            {
                label: selectedCourse.value
                    ? `Nilai ${selectedCourse.value}`
                    : 'Nilai Semua Mata Pelajaran',
                fill: true,
                borderColor: documentStyle.getPropertyValue('--p-cyan-500'),
                tension: 0.4,
                data: paginatedAttempts.map(c => c.score),
                studyMaterials,
            },
        ],
    };
});

const onRowUnselect = (event) => {
    selectedStudent.value = null;
    studentProgress.value = null;
}
// 📊 Distribusi nilai rata-rata (0–50, 51–70, 71–85, 86–100)
const distributionData = computed(() => {
    const labels = ['0-50', '51-70', '71-85', '86-100'];
    const counts = [0, 0, 0, 0];

    studentsProgres.value.result.forEach(s => {
        const score = s.average_score;
        if (score <= 50) counts[0]++;
        else if (score <= 70) counts[1]++;
        else if (score <= 85) counts[2]++;
        else counts[3]++;
    });

    return {
        labels,
        datasets: [
            {
                label: 'Jumlah Siswa',
                backgroundColor: '#42A5F5',
                data: counts
            }
        ]
    };
});

// slice data sesuai pagination
const paginatedStudents = computed(() => {
    const start = page.value * pageSize.value;
    const end = start + pageSize.value;
    return studentsProgres.value.result.slice(start, end);
});

const statusData = computed(() => {
    const labels = paginatedStudents.value.map(s => s.student_id);
    const costumLabels = paginatedStudents.value.map(s => s.name);
    return {
        labels,
        datasets: [
            {
                label: 'Selesai',
                backgroundColor: '#4CAF50',
                data: paginatedStudents.value.map(s => s.totalFinishedQuizzes),
                customLabels: costumLabels
            },
            {
                label: 'Tidak Mengerjakan',
                backgroundColor: '#F44336',
                data: paginatedStudents.value.map(s => s.totalUnfinishedQuizzes),
                customLabels: costumLabels
            },
            {
                label: 'Belum Mulai',
                backgroundColor: '#FFC107',
                data: paginatedStudents.value.map(s => s.totalUnstartedQuizzes),
                customLabels: costumLabels
            }
        ]
    };
});
</script>


<template>
    <Fluid class="grid grid-cols-12 gap-8">
        <div class="col-span-12 xl:col-span-6">
            <div class="card flex flex-col items-center">
                <p class="text-xl flex justify-center w-full text-gray-500 dark:text-gray-300 mb-2">
                    Rata - rata Nilai Seluruh Siswa
                </p>
                <Chart type="bar" :data="distributionData" :options="setDistributionDataOptions"
                    class="h-[30rem] w-full">
                </Chart>
            </div>
        </div>
        <div class="col-span-12 xl:col-span-6">
            <div class="card flex flex-col items-center">
                <p class="text-xl flex justify-center w-full text-gray-500 dark:text-gray-300 mb-2">
                    Status Pengerjaan Seluruh Siswa
                </p>
                <Chart type="bar" :data="statusData" :options="setStatusSiswaOptions" class="h-[30rem] w-full">
                </Chart>
                <Paginator :rows="pageSize" :totalRecords="studentsProgres.result.length" :first="page * pageSize"
                    @page="(e) => { page = e.page; }" class="mt-2" />
            </div>
        </div>
    </Fluid>
    <div class="flex flex-col">
        <div class="card w-full flex flex-col items-center justify-center text-gray-800 dark:text-gray-400 my-5">
            <p class="flex items-center justify-center text-xl font-semibold">
                Grafik Individu Siswa
            </p>
            <Button label="Pilih Siswa" @click="openStudentDialog = true" />
            <span v-if="selectedStudent" class="text-xl text-gray-500 dark:text-gray-400 mt-4">
                Siswa terpilih: <b>{{ selectedStudent.name }}</b>
            </span>
        </div>
        <Fluid class="grid grid-cols-12 gap-8">
            <div class="col-span-12 xl:col-span-6">
                <div class="card flex flex-col items-center">
                    <p class="text-lg text-center mb-2 text-gray-600 dark:text-gray-300">
                        Rata-rata Mingguan
                    </p>
                    <Chart type="line" :data="weeklyChartData" :options="setChartOptions" class="h-[30rem] w-full">
                    </Chart>
                </div>
            </div>
            <div class="col-span-12 xl:col-span-6">
                <div class="card flex flex-col items-center">
                    <p class="text-lg text-center mb-2 text-gray-600 dark:text-gray-300">
                        Rata-rata Bulanan
                    </p>
                    <Chart type="line" :data="monthlyChartData" :options="setChartOptions" class="h-[30rem] w-full">
                    </Chart>
                </div>
            </div>
            <div class="col-span-12 xl:col-span-6">
                <div class="card flex flex-col items-center">
                    <p class="text-lg text-center mb-2 text-gray-600 dark:text-gray-300">
                        Rata-rata per Mata Pelajaran
                    </p>
                    <div class="w-full flex justify-center mb-4">
                        <Select v-model="selectedCourse" :options="availableCourses" placeholder="Pilih Mata Pelajaran"
                            class="w-64" showClear />
                    </div>
                    <Chart type="line" :data="courseChartData" :options="setRadarOptions" class="h-[30rem] w-full" />
                    <Paginator v-if="studentProgress && studentProgress.attempts" :rows="coursePageSize" :totalRecords="selectedCourse
                        ? (studentProgress?.attempts?.filter(a => a.nama_mapel === selectedCourse)?.length || 0)
                        : (studentProgress?.attempts?.length || 0)" :first="coursePage * coursePageSize"
                        @page="(e) => { coursePage = e.page }" class="mt-3" />

                </div>
            </div>
            <div class="col-span-12 xl:col-span-6">
                <div class="card flex flex-col items-center">
                    <p class="text-lg text-center mb-2 text-gray-600 dark:text-gray-300">
                        Status Pengerjaan Siswa
                    </p>
                    <Chart type="doughnut" :data="statusStudentChartData" :options="setStatusStudentChartOptions"
                        class="h-[30rem] w-full">
                    </Chart>
                </div>
            </div>
        </Fluid>
    </div>
    <Dialog v-model:visible="openStudentDialog" :modal="true" :style="{ width: '450px' }">
        <DataTable v-model:selection="selectedStudent" :value="students" selectionMode="single" dataKey="id"
            :metaKeySelection="false" @rowSelect="onRowSelect" @rowUnselect="onRowUnselect" :scrollable="true"
            :filters="filters">
            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Pilih Siswa</h4>
                    <IconField>
                        <InputIcon><i class="pi pi-search" /></InputIcon>
                        <InputText v-model="filters['global'].value" placeholder="Search..." />
                    </IconField>
                </div>
            </template>
            <Column field="name" header="Nama"></Column>
            <Column field="user_id" header="User ID"></Column>
            <Column header="Kelas">
                <template #body="slotProps">
                    {{ slotProps.data.wali_kelas?.class_name }}
                </template>
            </Column>
        </DataTable>
    </Dialog>
</template>
