<script setup>
import { ref, onMounted, computed } from 'vue';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from '@/stores/auth';
import { classData } from '@/stores/classes';
import { coursesData } from '@/stores/courses';
import { quizzesData } from '@/stores/quizzes';
import { teachersData } from '@/stores/teacher';
import Skeleton from 'primevue/skeleton';
import dayjs from 'dayjs';
import axios from 'axios';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { useConfirm } from "primevue/useconfirm";
dayjs.extend(utc);
dayjs.extend(timezone);

// Etc variables
const photoQuizRemoved = ref(false);
const toast = useToast();
const classStore = classData();
const courseStore = coursesData();
const quizzDetailDialog = ref(false);
const teacherStore = teachersData();
const selectedStartDateFilter = ref(null);
const loading = ref(false);
const confirm = useConfirm();
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('id');
const TIMEZONE = 'Asia/Jakarta';
const authStore = useAuthStore();
const MAX_FILE_SIZE_MB = 2;
const selectedClass = ref(null);
const selectedClassFilter = ref(null);
const selectedCoursesFilter = ref(null);
const selectedTeacherFilter = ref(null);
const selectedTeacher = ref(null);
const selectedCourse = ref(null);
const previewImageUrl = ref(null);
const showPreviewDialog = ref(false);
const deleteDialog = ref(false);
const searchKeyword = ref('');
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const deleteSelectedDialog = ref(false);
// Quizz variables
const selectedFile = ref(null);
const isEdit = ref(false)
const selectedQuizzes = ref([]);
const quizzes = ref([]);
const showQuizDialog = ref(false);
const selectedQuiz = ref(null);
const resultQuizzes = ref([])
const quizzesStore = quizzesData();
const quizForm = ref({
    study_material: '',
    description: '',
    total_question: 1,
    duration: 30,
    strict: false,
    is_deleted: false,
    start: null,
    end: null
});
const currentPhotoUrl = ref(null);
const isQuizFormValid = computed(() => {
    const q = quizForm.value;
    return q.study_material && q.description && q.total_question > 0 && q.duration > 0 && q.start && q.end;
});
// End of quizz variables

// Question variables
const selectedQuestionFiles = ref({});
const showQuestionDialog = ref(false);
const questions = ref([]);
const dialogVisible = ref(false);
const currentQuestionIndex = ref(0);
const isLastQuestion = computed(() => currentQuestionIndex.value === questions.value.length - 1);
// End of quizz variables

// Option variables
const selectedOptionFiles = ref({});
const optionImageInput = ref([]);
// End of option variables
const filteredQuizzes = computed(() => {
    let result = [...quizzes.value];

    // Filter berdasarkan mode
    if (selectedClassFilter.value) {
        result = result.filter(q => q.class_id === selectedClassFilter.value);
    }

    if (selectedCoursesFilter.value) {
        result = result.filter(q => q.courses_id === selectedCoursesFilter.value);
    }
    if (selectedTeacherFilter.value) {
        result = result.filter(q => q.teacher_id === selectedTeacherFilter.value);
    }
    if (selectedStartDateFilter.value) {
        const selectedDate = dayjs(selectedStartDateFilter.value).startOf('day');
        result = result.filter(q => dayjs(q.start).isSame(selectedDate, 'day'));
    }
    // Filter berdasarkan keyword study_material
    if (searchKeyword.value.trim() !== '') {
        const keyword = searchKeyword.value.toLowerCase();
        result = result.filter(q => q.study_material.toLowerCase().includes(keyword));
    }
    console.log('selectedClass', selectedClassFilter.value);
    console.log('selectedCourses', selectedCoursesFilter.value);
    console.log('class_id from data', quizzes.value.map(q => q.class_id));
    console.log('courses_id from data', quizzes.value.map(q => q.courses_id));
    return result;
});
const clearFilter = () => {
    selectedClassFilter.value = null
    selectedCoursesFilter.value = null
    selectedTeacherFilter.value = null
    selectedStartDateFilter.value = null
    searchKeyword.value = ''
}
const isFilterActive = computed(() => {
    return selectedClassFilter.value || selectedCoursesFilter.value || selectedTeacherFilter.value || searchKeyword.value?.trim() || selectedStartDateFilter.value
})
onMounted(async () => {
    try {
        await authStore.fetchUser();
        await quizzesStore.fetchQuizzess();
        quizzes.value = quizzesStore.quizzes;
        if (!classStore.classes) await classStore.fetchClasses();
        if (!teacherStore.teachers) await teacherStore.fetchTeachers();
        if (!courseStore.courses) await courseStore.fetchCourses();
        console.log(quizzes.value);
        console.log(authStore.user);
    } catch (error) {

    }
});

// Helper functions
async function openDialog(quiz) {
    try {
        resultQuizzes.value = []
        const response = await axios.get(`/quizzes-summary/${quiz.id}`, {
            withCredentials: true
        });
        resultQuizzes.value = response.data?.quiz
        dialogVisible.value = true;
    } catch (error) {
        console.error("Error fetching quiz results:", error);
        toast.add({
            severity: 'error',
            summary: 'Error',
            detail: error.response?.data?.message || 'Gagal mengambil hasil kuis',
            life: 3000,
        });
    }
}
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
const getPhotoUrl = (photoPath) => {
    console.log(photoPath);
    return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};

function trimSeconds(date) {
    return dayjs(date).second(0).millisecond(0);
}

// Function to submit the quiz
async function submitQuizz() {
    try {
        await authStore.fetchUser();
    } catch (error) {
        console.log(error)
    }
    for (let i = 0; i < questions.value.length; i++) {
        if (!validateQuestion(i)) {
            return; // stop submit kalau ada yang tidak valid
        }
    }
    const formData = new FormData();
    const quizz = { ...quizForm.value };

    const fields = ["study_material", "description", "duration", "strict", "total_question", "is_deleted"];
    fields.forEach(f => formData.append(f, quizz[f]));
    formData.append("updated_by", authStore.user.user_id);
    formData.append("updated_by_role", authStore.user.role);
    formData.append("start", trimSeconds(quizz.start).toISOString());
    formData.append("end", trimSeconds(quizz.end).toISOString());
    formData.append("courses_id", selectedCourse.value);
    formData.append("teacher_id", selectedTeacher.value);
    formData.append("class_id", selectedClass.value);

    // Gambar kuis
    if (selectedFile.value?.file) {
        formData.append('quiz_image', selectedFile.value.file);
    } else if (photoQuizRemoved.value) {
        formData.append('remove_quiz_image', true);
    }
    console.log(selectedFile.value);
    console.log(photoQuizRemoved.value);
    // Soal + opsi
    const questionsData = questions.value.map((q, qIndex) => {
        let soalFile = selectedQuestionFiles.value[qIndex]?.file || null;
        let soalRemoved = selectedQuestionFiles.value[qIndex]?.removed || false;
        if (soalFile) {
            formData.append(`question_image_${qIndex}`, soalFile);
        }
        const optionsData = q.options.map((opt, oIndex) => {
            let opsiFile = selectedOptionFiles.value[qIndex]?.[oIndex]?.file || null;
            let opsiRemoved = selectedOptionFiles.value[qIndex]?.[oIndex]?.removed || false;
            if (opsiFile) {
                formData.append(`option_image_${qIndex}_${oIndex}`, opsiFile);
            }
            return {
                id: opt.id ?? null,
                option_text: opt.option_text,
                is_correct: opt.is_correct,
                remove_image: opsiRemoved
            };
        });

        return {
            id: q.id ?? null,
            question_text: q.question_text,
            point: q.point,
            remove_image: soalRemoved,
            options: optionsData
        };
    });

    formData.append("questions", JSON.stringify(questionsData));

    try {
        let response;
        if (quizz.id) {
            // EDIT
            response = await axios.patch(`/quizz/update/administrator/${quizz.id}`, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            isEdit.value = false
        } else {
            // CREATE
            formData.append("created_by", authStore.user.user_id);
            response = await axios.post("/api/quizz", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
        }

        toast.add({
            severity: 'success',
            summary: 'Sukses',
            detail: response?.data?.message || (quizz.id ? 'Kuis berhasil diupdate' : 'Kuis berhasil dibuat'),
            life: 3000,
        });

        // Reset state setelah simpan
        quizForm.value = {
            study_material: '',
            description: '',
            duration: 30,
            strict: false,
            total_question: 1,
            is_deleted: false,
            start: '',
            end: ''
        };
        selectedFile.value = null;
        selectedQuestionFiles.value = {};
        selectedOptionFiles.value = {};
        questions.value = [];
        selectedClass.value = null;
        selectedCourse.value = null;
        selectedTeacher.value = null;
        currentPhotoUrl.value = null;

        await quizzesStore.fetchQuizzess(); // refresh data
        quizzes.value = quizzesStore.quizzes;
        showQuestionDialog.value = false;
        showQuizDialog.value = false;
    } catch (error) {
        console.error("Gagal:", error.response?.data || error.message);
        toast.add({
            severity: 'error',
            summary: 'Error',
            detail: error.response?.data?.message || 'Gagal menyimpan kuis',
            life: 3000,
        });
    }
}
function confirmDeleteSelected() {
    if (!selectedQuizzes.value.length) {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Tidak ada kuis yang dipilih', life: 3000 });
        return;
    }
    deleteSelectedDialog.value = true;
}
async function deleteSelectedQuizzes() {
    loading.value = true;
    try {
        for (const quizz of selectedQuizzes.value) {
            await quizzesStore.deleteQuizzPermanent(quizz.id);
        }
        await quizzesStore.fetchQuizzess();
        quizzes.value = quizzesStore.quizzes;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Semua kuis terpilih berhasil dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal menghapus sebagian kuis', life: 3000 });
    } finally {
        deleteSelectedDialog.value = false;
        selectedQuizzes.value = [];
        loading.value = false;
    }
}
function openEditQuizz(quizz) {
    isEdit.value = true
    quizForm.value = {
        id: quizz.id,
        study_material: quizz.study_material,
        description: quizz.description,
        duration: quizz.duration,
        strict: quizz.strict,
        is_deleted: quizz.is_deleted,
        total_question: quizz.total_question,
        start: dayjs(quizz.start).tz(TIMEZONE).toDate(),
        end: dayjs(quizz.end).tz(TIMEZONE).toDate()
    };
    selectedClass.value = quizz.class_id;
    selectedCourse.value = quizz.courses_id;
    selectedTeacher.value = quizz.teacher_id;
    selectedFile.value = null;
    if (quizz.image) {
        selectedFile.value = { file: null, existingPath: quizz.image };
        currentPhotoUrl.value = getPhotoUrl(quizz.image);
    } else {
        selectedFile.value = null;
        currentPhotoUrl.value = null;
    }
    // Soal + opsi lama
    questions.value = quizz.questions.map((q, qIndex) => {
        if (q.image) {
            selectedQuestionFiles.value[qIndex] = { existingPath: q.image, file: null };
        }
        selectedOptionFiles.value[qIndex] = [];
        q.options.forEach((opt, oIndex) => {
            if (opt.image) {
                selectedOptionFiles.value[qIndex][oIndex] = { existingPath: opt.image, file: null };
            }
        });
        return {
            id: q.id,
            question_text: q.question_text,
            point: q.point,
            options: q.options.map(o => ({
                id: o.id,
                option_text: o.option_text,
                is_correct: o.is_correct
            }))
        };
    });

    showQuizDialog.value = true;
}

// Function for quizz
function onFileChangeAdvanced(event) {
    const file = event.files?.[0];
    console.log(file);
    if (file) {
        selectedFile.value = { file }; // Selalu objek
        photoQuizRemoved.value = false; // Reset flag hapus
        currentPhotoUrl.value = URL.createObjectURL(file);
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
function openQuizzDetail(quizz) {
    selectedQuiz.value = quizz;
    console.log('Kuis: ', selectedQuiz.value)
    quizzDetailDialog.value = true;
}
function toggleShowQuizzDialog() {
    isEdit.value = false
    quizForm.value = {
        study_material: '',
        description: '',
        duration: 30,
        strict: false,
        total_question: 1,
        is_deleted: false,
        start: '',
        end: ''
    };
    selectedFile.value = null;
    selectedQuestionFiles.value = {};
    selectedOptionFiles.value = {};
    questions.value = [];
    selectedClass.value = null;
    selectedCourse.value = null;
    selectedTeacher.value = null;
    currentPhotoUrl.value = null;
    showQuizDialog.value = !showQuizDialog.value;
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
    console.log(selectedFile.value?.existingPath);
    console.log(photoQuizRemoved.value);
}
// End of quizz functions

// Function for question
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

function onQuestionPhotoSelectedManual(event, index) {
    const file = event.target.files?.[0];
    if (file) {
        selectedQuestionFiles.value[index] = { file }; // <-- selalu objek
    }
    console.log("foto dipilih", selectedQuestionFiles.value[index]);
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

function proceedToQuestions() {
    const editingQuiz = quizzesStore.quizzes.find(q => q.id === quizForm.value.id);
    const originalQuestions = editingQuiz ? editingQuiz.questions : [];
    const totalQuestions = quizForm.value.total_question;

    // 🟢 Pertama kali masuk: seed dari originalQuestions (kalau edit) atau generate kosong
    if (questions.value.length === 0) {
        if (originalQuestions.length) {
            questions.value = JSON.parse(JSON.stringify(originalQuestions));
        } else {
            questions.value = Array.from({ length: totalQuestions }, () => ({
                question_text: '',
                point: null,
                options: Array.from({ length: 4 }, () => ({
                    option_text: '',
                    is_correct: false
                }))
            }));
        }
    }

    // 🟢 Kalau jumlah soal berubah → adjust, tanpa menghapus isi lama
    if (questions.value.length < totalQuestions) {
        // Tambah soal di akhir
        const diff = totalQuestions - questions.value.length;
        for (let i = 0; i < diff; i++) {
            questions.value.push({
                question_text: '',
                point: null,
                options: Array.from({ length: 4 }, () => ({
                    option_text: '',
                    is_correct: false
                }))
            });
        }
    } else if (questions.value.length > totalQuestions) {
        // Potong soal dari belakang
        questions.value = questions.value.slice(0, totalQuestions);
        // Hapus file gambar terkait soal & opsi yang dihapus
        for (let i = totalQuestions; i < questions.value.length; i++) {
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

function onOptionPhotoSelectedManual(event, idx) {
    const files = event.target.files?.[0];
    const qIdx = currentQuestionIndex.value;
    if (!selectedOptionFiles.value[qIdx]) selectedOptionFiles.value[qIdx] = [];
    if (files) {
        selectedOptionFiles.value[qIdx][idx] = { file: files }; // <-- assign sebagai objek
    }
    console.log("foto dipilih", selectedOptionFiles.value[qIdx][idx]);
}

const previewOptionPhoto = (qIndex, oIndex) => {
    const selected = selectedOptionFiles.value[qIndex]?.[oIndex];

    if (selected?.file) {
        previewImageUrl.value = URL.createObjectURL(selected.file);
    } else if (selected?.existingPath) {
        previewImageUrl.value = getPhotoUrl(selected.existingPath);
    }
    showPreviewDialog.value = true;
};

// End of option functions

function confirmDeleteQuizz(quizz) {
    selectedQuiz.value = quizz;
    deleteDialog.value = true;
}
async function deleteStudentQuizzAttempt(studentId, quizId) {
    confirm.require({
        message: 'Anda yakin ingin menghapus riwayat kuis siswa ini? Tindakan ini tidak dapat dibatalkan.',
        header: 'Konfirmasi Hapus Riwayat Kuis Siswa',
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
                loading.value = true;
                await axios.delete(`/quiz-attempts/del-attempts/${quizId}/${studentId}`, {
                    withCredentials: true
                });
                toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Riwayat kuis siswa berhasil dihapus', life: 3000 });
                // Refresh data hasil kuis
                if (resultQuizzes.value) {
                    const response = await axios.get(`/quizzes-summary/${resultQuizzes.value.quiz_id}`, {
                        withCredentials: true
                    });
                    resultQuizzes.value = response.data?.quiz;
                }
            } catch (error) {
                console.error("Error deleting quiz attempts:", error);
                toast.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: error.response?.data?.message || 'Gagal menghapus riwayat kuis siswa',
                    life: 3000,
                });
            } finally {
                loading.value = false;
            }
        },
        // reject: () => {
        //     isPointReset.value = false;
        // }
    });
}
function deleteQuizz() {
    confirm.require({
        message: 'Anda yakin ingin menghapus kuis ini secara permanen? Tindakan ini dapat menghapus seluruh riwayat pengerjaan siswa pada kuis ini, dan mengurangi perolehan poin siswa. Tindakan ini tidak dapat dibatalkan dan akan menghapus seluruh data terkait kuis ini.',
        header: 'Konfirmasi Hapus Kuis',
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
            loading.value = true;
            try {
                console.log("user_id: ", selectedQuiz.value.id);
                await quizzesStore.deleteQuizzPermanent(selectedQuiz.value.id);
                await quizzesStore.fetchQuizzess(); // refresh data
                quizzes.value = quizzesStore.quizzes;
                toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Quiz Berhasil Dihapus', life: 3000 });
            } catch (err) {
                toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal hapus kuis', life: 3000 });
            } finally {
                deleteDialog.value = false;
                loading.value = false;
            }
        },
        // reject: () => {
        //     isPointReset.value = false;
        // }
    });
}

function formatDate(dateStr) {
    return dateStr
        ? dayjs.utc(dateStr).tz(TIMEZONE).format('dddd, DD/MM/YYYY HH:mm')
        : '-';
}
const downloadQuizPdf = async () => {
    if (!resultQuizzes.value) return;

    try {
        const response = await quizzesStore.downloadPdf(resultQuizzes.value.study_material, resultQuizzes.value.teacher_name, resultQuizzes.value.class_name, resultQuizzes.value.courses_name, formatDate(resultQuizzes.value.start), resultQuizzes.value.student_list);

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute(
            'download',
            `Hasil_Kuis_${resultQuizzes.value.study_material}.pdf`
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
    <div class="card">

        <Toolbar class="mb-6 relative">
            <template #start>
                <div class="hidden lg:flex gap-2 items-center flex-wrap">
                    <Button label="New" icon="pi pi-plus" severity="secondary" @click="toggleShowQuizzDialog()" />
                    <Button label="Delete Selected" icon="pi pi-trash" severity="danger"
                        :disabled="!selectedQuizzes.length" @click="confirmDeleteSelected" />
                    <!-- Dropdown filter kelas -->
                    <Button icon="pi pi-filter" @click="$refs.filterPopover.toggle($event)" outlined />
                    <Popover ref="filterPopover">
                        <div class="flex flex-col gap-3 w-64">
                            <!-- Filter Kelas -->
                            <Select v-model="selectedClassFilter" :options="classStore.classes" optionLabel="class_name"
                                optionValue="id" placeholder="Pilih Kelas" showClear class="w-full" />

                            <!-- Filter Mapel -->
                            <Select v-model="selectedCoursesFilter" :options="courseStore.courses"
                                optionLabel="nama_mapel" optionValue="kd_mapel" placeholder="Pilih Mapel" showClear
                                class="w-full" />
                            <Select v-model="selectedTeacherFilter" :options="courseStore.courses"
                                optionLabel="nama_mapel" optionValue="kd_mapel" placeholder="Pilih Mapel" showClear
                                class="w-full" />
                            <DatePicker v-model="selectedStartDateFilter" placeholder="Tanggal Mulai Kuis" showIcon
                                class="w-full" />
                            <!-- Search -->
                            <InputText v-model="searchKeyword" placeholder="Cari Materi..." class="w-full" />

                            <!-- Clear Filter -->
                            <Button v-if="isFilterActive" label="Clear Filter" icon="pi pi-filter-slash"
                                @click="clearFilter" outlined />
                        </div>
                    </Popover>
                </div>
            </template>
            <template #end>
                <!-- Tombol titik tiga untuk mobile -->
                <div class="lg:hidden flex justify-between relative z-50 w-full">
                    <button class="layout-topbar-menu-button layout-topbar-action" v-styleclass="{
                        selector: '@next',
                        enterFromClass: 'hidden',
                        enterActiveClass: 'animate-scalein',
                        leaveToClass: 'hidden',
                        leaveActiveClass: 'animate-fadeout',
                        hideOnOutsideClick: true
                    }">
                        <i class="pi pi-ellipsis-v"></i>
                    </button>
                    <div
                        class="layout-topbar-menu absolute right-0 mt-2 hidden w-64 bg-white shadow-lg rounded-md z-50 p-2">
                        <Button label="New" icon="pi pi-plus" severity="secondary" @click="toggleShowQuizzDialog()" />
                        <!-- Dropdown filter kelas -->
                        <Button icon="pi pi-filter" @click="$refs.filterPopover.toggle($event)" outlined />
                        <Button label="Delete Selected" icon="pi pi-trash" severity="danger"
                            :disabled="!selectedQuizzes.length" @click="confirmDeleteSelected" />
                        <Popover ref="filterPopover">
                            <div class="flex flex-col gap-3 w-64">
                                <!-- Filter Kelas -->
                                <Select v-model="selectedClassFilter" :options="classStore.classes"
                                    optionLabel="class_name" optionValue="id" placeholder="Pilih Kelas" showClear
                                    class="w-full" />

                                <!-- Filter Mapel -->
                                <Select v-model="selectedCoursesFilter" :options="courseStore.courses"
                                    optionLabel="nama_mapel" optionValue="kd_mapel" placeholder="Pilih Mapel" showClear
                                    class="w-full" />
                                <Select v-model="selectedTeacherFilter" :options="teacherStore.teachers"
                                    optionLabel="name" optionValue="user_id" placeholder="Pilih Guru" showClear
                                    class="w-full" />
                                <DatePicker v-model="selectedStartDateFilter" placeholder="Tanggal Mulai Kuis" showIcon
                                    class="w-full" />

                                <!-- Search -->
                                <InputText v-model="searchKeyword" placeholder="Cari Materi..." class="w-full" />

                                <!-- Clear Filter -->
                                <Button v-if="isFilterActive" label="Clear Filter" icon="pi pi-filter-slash"
                                    @click="clearFilter" outlined />
                            </div>
                        </Popover>
                    </div>
                </div>
            </template>
        </Toolbar>

        <!-- Skeleton Loading -->
        <div v-if="loading" class="space-y-2">
            <Skeleton width="30%" height="2rem" class="rounded" />
            <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
        </div>

        <!-- Tabel Quiz -->
        <DataTable v-else v-model:selection="selectedQuizzes" :value="filteredQuizzes" dataKey="id"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            :paginator="true" :rows="10" :filters="filters" :rowsPerPageOptions="[5, 10, 25]"
            currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} kuis">
            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Kelola Kuis</h4>
                </div>
            </template>
            <!-- ✅ Kolom selection dan expander -->
            <Column selectionMode="multiple" style="width: 3rem" />

            <!-- ✅ Kolom utama -->
            <Column field="study_material" header="Materi" sortable />
            <Column field="teacher_id" header="ID Guru" sortable />
            <Column header="Nama Guru">
                <template #body="slotProps">
                    {{ slotProps.data.teacherDetails?.name || '-' }}
                </template>
            </Column>
            <Column header="Mata Pelajaran">
                <template #body="slotProps">
                    {{ slotProps.data.coursesIdDetails?.nama_mapel || '-' }}
                </template>
            </Column>
            <Column header="Kelas">
                <template #body="slotProps">
                    {{ slotProps.data.classDetails?.class_name || '-' }}
                </template>
            </Column>
            <Column header="Mulai">
                <template #body="slotProps">
                    {{ formatDate(slotProps.data.start) || '-' }}
                </template>
            </Column>
            <Column field="is_active" header="Status" sortable>
                <template #body="slotProps">
                    <Tag :value="slotProps.data.is_active ? 'Aktif' : 'Non-Aktif'"
                        :severity="slotProps.data.is_active ? 'success' : 'danger'" />
                </template>
            </Column>
            <Column field="is_deleted" header="Dihapus" sortable>
                <template #body="slotProps">
                    <Tag :value="slotProps.data.is_deleted ? 'Ya' : 'Tidak'"
                        :severity="slotProps.data.is_deleted ? 'success' : 'danger'" />
                </template>
            </Column>
            <Column header="Aksi">
                <template #body="slotProps">
                    <Button icon="pi pi-eye" severity="info" class="mr-2" @click="openQuizzDetail(slotProps.data)" />
                    <Button icon="pi pi-external-link" @click="openDialog(slotProps.data)" class="mr-2" />
                    <Button icon="pi pi-pencil" @click="openEditQuizz(slotProps.data)" class="mr-2" />
                    <Button icon="pi pi-trash" severity="danger" @click="confirmDeleteQuizz(slotProps.data)" />
                </template>
            </Column>
            <template #empty>
                <div class="text-center text-gray-500 p-4">
                    <i class="pi pi-search text-4xl mb-2" />
                    <div>Data tidak ditemukan</div>
                </div>
            </template>
        </DataTable>
        <Dialog v-model:visible="showQuizDialog" modal :header="isEdit ? 'Edit Kuis' : 'Buat Kuis Baru'"
            :style="{ width: '450px' }" class="mx-2">
            <div class="p-fluid space-y-3 p-2">
                <div class="flex items-start gap-2 mb-2">
                    <label>Strict</label>
                    <Checkbox v-model="quizForm.strict" :binary="true" />
                </div>
                <FloatLabel variant="on">
                    <Select v-model="selectedClass" :options="classStore.classes" optionLabel="class_name"
                        optionValue="id" class="w-full" id="class" :disabled="isEdit" />
                    <label for="class">Kelas</label>
                </FloatLabel>
                <FloatLabel variant="on">
                    <Select v-model="selectedCourse" :options="courseStore.courses" optionLabel="nama_mapel"
                        optionValue="kd_mapel" class="w-full" id="courses" :disabled="isEdit" />
                    <label for="courses">Mata Pelajaran</label>
                </FloatLabel>
                <FloatLabel variant="on">
                    <Select v-model="selectedTeacher" :options="teacherStore.teachers" optionLabel="name"
                        optionValue="user_id" class="w-full" id="teachers" :disabled="isEdit" />
                    <label for="teachers">Guru</label>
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
                    <InputNumber v-model="quizForm.total_question" id="total_questions" :min="1" class="w-full"
                        :disabled="isEdit" />
                    <label for="total_questions">Total Soal</label>
                </FloatLabel>
                <FloatLabel variant="on" v-if="isEdit">
                    <Select v-model="quizForm.is_deleted"
                        :options="[{ label: 'Ya', value: true }, { label: 'Tidak', value: false }]" optionLabel="label"
                        id="is_deleted" class="w-full" optionValue="value" />
                    <label for="is_deleted">Dihapus</label>
                </FloatLabel>
                <FloatLabel variant="on">
                    <InputNumber v-model="quizForm.duration" id="duration" :min="1" class="w-full" />
                    <label for="duration">Durasi (Menit)</label>
                </FloatLabel>
                <FloatLabel variant="on">
                    <DatePicker v-model="quizForm.start" showIcon showTime fluid iconDisplay="input" hourFormat="24"
                        id="start" dateFormat="DD dd/mm/yy" class="w-full" :disabled="isEdit" />
                    <label for="start">Tanggal & Jam Mulai</label>
                </FloatLabel>
                <FloatLabel variant="on">
                    <DatePicker v-model="quizForm.end" showIcon showTime fluid iconDisplay="input" hourFormat="24"
                        dateFormat="DD dd/mm/yy" id="end" class="w-full" :disabled="isEdit" />
                    <label for="end">Tanggal & Jam Selesai</label>
                </FloatLabel>
                <div>
                    <label>Gambar</label>
                    <div class="card flex flex-col items-center gap-6">
                        <FileUpload name="foto" mode="basic" @select="onFileChangeAdvanced" accept="image/*"
                            customUpload auto severity="secondary" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024"
                            chooseLabel="Pilih Gambar" class="p-button-outlined" />
                        <div v-if="currentPhotoUrl" class="flex flex-col items-center gap-3">
                            <Button label="Hapus Foto" icon="pi pi-trash" severity="danger"
                                @click="removeQuizPhoto()" />
                            <img :src="currentPhotoUrl" alt="Image" class="shadow-md rounded-xl w-full sm:w-64" />
                        </div>
                    </div>
                </div>
            </div>
            <template #footer>
                <Button :label="isEdit ? 'Edit Kuis' : 'Lanjut'" icon="pi pi-arrow-right" @click="proceedToQuestions"
                    :disabled="!isQuizFormValid" />
                <Button v-if="isEdit" label="Simpan" icon="pi pi-save" @click="submitQuizz()"
                    :disabled="!isQuizFormValid" />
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
                        @click="showQuestionDialog = false; showQuizDialog = true" severity="secondary"
                        class="rounded-lg" />
                </div>
                <div class="p-fluid space-y-4">
                    <div class="flex items-stretch gap-3">
                        <Textarea v-model="questions[currentQuestionIndex].question_text" placeholder="Teks soal"
                            autoResize rows="3" class="w-full rounded-lg border-gray-300" />
                        <div class="flex flex-col h-full justify-between">
                            <input type="file" accept="image/*" :style="{ display: 'none' }" ref="questionImageInput"
                                @change="(e) => onQuestionPhotoSelectedManual(e, currentQuestionIndex)" />

                            <Button icon="pi pi-image" text aria-label="Upload Foto"
                                @click="$refs.questionImageInput.click()" class="h-1/3" />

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
                    <InputNumber v-model="questions[currentQuestionIndex].point" placeholder="Poin (opsional)"
                        class="w-16 rounded-lg border-gray-300" />
                    <div v-for="(option, idx) in questions[currentQuestionIndex].options" :key="idx"
                        class="flex gap-3 items-center">
                        <div class="w-full">
                            <InputText v-model="option.option_text" placeholder="Pilihan jawaban"
                                class="w-full rounded-lg border-gray-300" />
                            <div class="flex flex-row">
                                <!-- Hidden input file -->
                                <input type="file" accept="image/*" :style="{ display: 'none' }"
                                    :ref="el => optionImageInput[idx] = el"
                                    @change="(e) => onOptionPhotoSelectedManual(e, idx)" />

                                <!-- Upload -->
                                <Button icon="pi pi-image" text aria-label="Upload Foto"
                                    @click="optionImageInput[idx]?.click()" />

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
                        <Checkbox v-model="option.is_correct" :binary="true" class="ml-2" />
                        <label class="ml-1 font-medium text-gray-600 dark:text-gray-300">Benar</label>
                    </div>
                </div>
            </div>
            <template #footer>
                <Button label="Kembali" icon="pi pi-arrow-left" @click="prevQuestion"
                    :disabled="currentQuestionIndex === 0" text class="rounded-lg" />
                <Button label="Lanjut" icon="pi pi-arrow-right" @click="nextQuestion" v-if="!isLastQuestion"
                    class="rounded-lg" />
                <Button label="Simpan Kuis" icon="pi pi-save" @click="submitQuizz" v-else class="rounded-lg" />
            </template>
        </Dialog>

        <Dialog v-model:visible="showPreviewDialog" modal header="Preview Foto" :style="{ width: '350px' }">
            <img :src="previewImageUrl" alt="Preview" class="w-full h-auto" />
        </Dialog>

        <Dialog v-model:visible="quizzDetailDialog" header="Detail Kuis" :modal="true" :style="{ width: '500px' }">
            <div class="flex flex-col gap-3">
                <div class="flex flex-col items-center mb-4">
                    <div class="w-24 h-24 rounded-full overflow-hidden mb-2">
                        <img v-if="selectedQuiz?.image" :src="getPhotoUrl(selectedQuiz.image)"
                            class="w-full h-full object-cover" />
                        <div v-else
                            class="w-full h-full flex items-center justify-center bg-gray-400 text-white text-xl font-bold">
                            IMG
                        </div>
                    </div>
                    <h3 class="text-lg font-bold">{{ selectedQuiz?.study_material }}</h3>
                    <p class="text-gray-500">{{ selectedQuiz?.description }}</p>
                </div>

                <div class="space-y-2">
                    <p><b>Kelas:</b> {{ selectedQuiz?.classDetails.class_name || '-' }}</p>
                    <p><b>Nama Guru:</b> {{ selectedQuiz?.teacherDetails?.name || '-' }}</p>
                    <p><b>Mata Pelajaran:</b> {{ selectedQuiz?.coursesIdDetails?.nama_mapel || '-' }}</p>
                    <p><b>Jumlah Soal:</b> {{ selectedQuiz?.total_question }}</p>
                    <p><b>Durasi:</b> {{ selectedQuiz?.duration }} Menit</p>
                    <p><b>Tanggal Mulai:</b> {{ formatDate(selectedQuiz?.start) }}</p>
                    <p><b>Tanggal Selesai:</b> {{ formatDate(selectedQuiz?.end) }}</p>
                    <p><b>Dibuat Oleh:</b> {{ selectedQuiz?.created_by }}</p>
                    <p><b>Diupdate Oleh:</b> {{ selectedQuiz?.updated_by }}</p>
                    <p><b>Tanggal Dibuat:</b> {{ formatDate(selectedQuiz?.created_at) }}</p>
                </div>
            </div>
        </Dialog>

        <!-- Dialog Konfirmasi Hapus -->
        <Dialog v-model:visible="deleteDialog" header="Konfirmasi Hapus" :modal="true" :style="{ width: '400px' }">
            <div>Yakin ingin menghapus kuis <b>{{ selectedQuiz?.study_material }}</b>?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteQuizz" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="deleteSelectedDialog" header="Konfirmasi Hapus" :modal="true"
            :style="{ width: '400px' }">
            <div>Yakin ingin menghapus <b>{{ selectedQuizzes.length }}</b> kuis terpilih?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteSelectedDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteSelectedQuizzes"
                    :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="dialogVisible"
            :header="resultQuizzes ? `Hasil Kuis: ${resultQuizzes.study_material} (${resultQuizzes?.class_name || '-'})` : 'Hasil Kuis'"
            :style="{ width: '75vw' }" maximizable modal>
            <div class="mb-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                    <div class="flex flex-col gap-1">
                        <p><strong>Mapel:</strong> {{ resultQuizzes?.courses_name || '-' }}</p>
                        <p><strong>Jumlah Soal:</strong> {{ resultQuizzes?.total_questions || '-' }}</p>
                        <p><strong>Jumlah Siswa:</strong> {{ resultQuizzes?.total_students || '-' }}</p>
                    </div>
                    <div class="flex flex-col gap-1">
                        <p><strong>Rata-rata Nilai:</strong> {{ resultQuizzes?.summary?.average_score || '-' }}</p>
                        <p><strong>Mengerjakan:</strong> {{ resultQuizzes?.summary?.already_submitted || '-' }}</p>
                        <p><strong>Tidak Mengerjakan:</strong> {{ resultQuizzes?.summary?.not_doing || '-' }}</p>

                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 mt-4">
                    <div>
                        <p><strong>Waktu Mulai:</strong>
                            {{ resultQuizzes ? formatDate(resultQuizzes.start) : '-' }}
                        </p>
                    </div>
                    <div>
                        <p class="mb-0"><strong>Waktu Selesai:</strong>
                            {{ resultQuizzes ? formatDate(resultQuizzes.end) : '-' }}
                        </p>
                    </div>
                </div>
            </div>
            <DataTable :value="resultQuizzes?.student_list || []" scrollable scrollHeight="flex"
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
                <Column v-if="resultQuizzes?.strict" header="Jumlah Pelanggaran">
                    <template #body="{ data }">
                        {{ data.violation_count ?? '-' }}
                    </template>
                </Column>
                <Column header="Aksi">
                    <template #body="{ data }">
                        <Button icon="pi pi-trash" severity="danger" text
                            @click="deleteStudentQuizzAttempt(data.student_user_id, resultQuizzes.quiz_id)" />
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
