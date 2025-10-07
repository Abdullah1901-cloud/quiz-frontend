<script setup>
import { ref, onMounted, computed } from 'vue';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from '@/stores/auth';
import { coursesData } from '@/stores/courses';
import Skeleton from 'primevue/skeleton';
import Dropdown from 'primevue/dropdown';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'Asia/Jakarta';
const Course = coursesData();
const auth = useAuthStore();
const toast = useToast();
const courses = ref([]);
const loading = ref(false);
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const selectedCourses = ref([]);
const deleteSelectedDialog = ref(false);
const deleteDialog = ref(false);
const selectedCourse = ref(null);
const updateSelectedDialog = ref(false);

const courseDialog = ref(false);
const isEdit = ref(false);
const formCourse = ref({
    kd_mapel: '',
    nama_mapel: '',
});
onMounted(async () => {
    if (auth.user?.role === "administrator") {
        loading.value = true;
        try {
            await Course.fetchCourses();
            courses.value = Course.courses;
        } catch (err) {
            console.log(err);
        } finally {
            console.log("Courses : ", courses.value);
            loading.value = false;
        }
    }
});

function confirmDeleteSelected() {
    if (!selectedCourses.value.length) {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Tidak ada mata pelajaran yang dipilih', life: 3000 });
        return;
    }
    deleteSelectedDialog.value = true;
}
async function deleteSelectedCourses() {
    loading.value = true;
    try {
        for (const course of selectedCourses.value) {
            await Course.deleteCourse(course.id);
        }
        await Course.fetchCourses();
        courses.value = Course.courses;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Semua mata pelajaran terpilih berhasil dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal menghapus sebagian mata pelajaran', life: 3000 });
    } finally {
        deleteSelectedDialog.value = false;
        selectedCourses.value = [];
        loading.value = false;
    }
}
function openNewCourse() {
    isEdit.value = false;
    formCourse.value = {
        kd_mapel: '', nama_mapel: ''
    };
    courseDialog.value = true;
}

function openEditCourse(course) {
    isEdit.value = true;
    formCourse.value = { ...course };
    courseDialog.value = true;
}
async function saveCourse() {
    loading.value = true;
    try {
        if (!formCourse.value.kd_mapel || !formCourse.value.nama_mapel) {
            toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Harap lengkapi data', life: 3000 });
            return;
        }

        if (isEdit.value) {
            console.log("Update data mapel...");
            await Course.updateCourse(formCourse.value.id, {
                ...formCourse.value,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });
        } else {
            console.log("Menambah data mapel...");
            const response = await Course.addCourse({
                ...formCourse.value,
                created_by: auth.user.user_id,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            const courseId = response?.data?.id || formCourse.value.id;
            console.log("ID Mapel baru:", courseId);
        }

        toast.add({ severity: 'success', summary: 'Berhasil', detail: isEdit.value ? 'Data mata pelajaran diupdate' : 'Data mata pelajaran ditambahkan', life: 3000 });
        await Course.fetchCourses();
        courses.value = Course.courses;
        await new Promise(resolve => setTimeout(resolve, 300));
        courseDialog.value = false;
    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    } finally {
        loading.value = false;
    }
}


function confirmDeleteCourse(course) {
    selectedCourse.value = course;
    deleteDialog.value = true;
}

async function deleteCourse() {
    loading.value = true;
    try {
        console.log("id: ", selectedCourse.value.id);
        await Course.deleteCourse(selectedCourse.value.id);
        await Course.fetchCourses(); // refresh data
        courses.value = Course.courses;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Data mata pelajaran dihapus', life: 3000 });
    } catch (err) {
        console.log(err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal hapus mata pelajaran', life: 3000 });
    } finally {
        deleteDialog.value = false;
        loading.value = false;
    }
}

function formatDate(dateStr) {
    return dateStr
        ? dayjs.utc(dateStr).tz(TIMEZONE).format('DD/MM/YYYY HH:mm')
        : '-';
}
</script>

<template>
    <div class="card">

        <Toolbar class="mb-6 relative">
            <template #start>
                <div class="hidden lg:flex gap-2 items-center flex-wrap">
                    <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewCourse" />
                    <Button label="Delete Selected" icon="pi pi-trash" severity="danger"
                        :disabled="!selectedCourses.length" @click="confirmDeleteSelected" />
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
                        <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewCourse"
                            class="w-full mb-2" />
                        <Button label="Delete Selected" icon="pi pi-trash" severity="danger" class="w-full mb-2"
                            :disabled="!selectedCourses.length" @click="confirmDeleteSelected" />
                    </div>
                </div>
            </template>
        </Toolbar>

        <!-- Skeleton Loading -->
        <div v-if="loading" class="space-y-2">
            <Skeleton width="30%" height="2rem" class="rounded" />
            <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
        </div>

        <!-- Tabel Kelas -->
        <DataTable v-else v-model:selection="selectedCourses" :value="courses" dataKey="id"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            :paginator="true" :rows="10" :filters="filters" :rowsPerPageOptions="[5, 10, 25]"
            currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} mapel">

            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Kelola Mata Pelajaran</h4>
                    <IconField>
                        <InputIcon><i class="pi pi-search" /></InputIcon>
                        <InputText v-model="filters['global'].value" placeholder="Search..." />
                    </IconField>
                </div>
            </template>

            <!-- ✅ Kolom selection -->
            <Column selectionMode="multiple" style="width: 3rem" />

            <!-- ✅ Kolom utama -->
            <Column field="kd_mapel" header="Kode Mata Pelajaran" sortable />            
            <Column field="nama_mapel" header="Nama Mata Pelajaran" sortable />            

            <Column field="created_at" header="Dibuat" sortable>
                <template #body="row">
                    {{ formatDate(row.data.created_at) }}
                </template>
            </Column>
            <Column field="updated_at" header="Diubah" sortable>
                <template #body="row">
                    {{ formatDate(row.data.updated_at) }}
                </template>
            </Column>
            <Column header="Dibuat Oleh">
                <template #body="row">
                    {{ row.data.created_by || '-' }}
                </template>
            </Column>
            <Column header="Diubah Oleh" sortable>
                <template #body="row">
                    {{ row.data.updated_by || '-' }} ( {{ row.data.updated_by_role || '-' }} )
                </template>
            </Column>
            <Column header="Aksi">
                <template #body="slotProps">
                    <Button icon="pi pi-pencil" @click="openEditCourse(slotProps.data)" class="mr-2" />
                    <Button icon="pi pi-trash" severity="danger" @click="confirmDeleteCourse(slotProps.data)" />
                </template>
            </Column>

            <template #empty>
                <div class="text-center text-gray-500 p-4">
                    <i class="pi pi-search text-4xl mb-2" />
                    <div>Data tidak ditemukan</div>
                </div>
            </template>
        </DataTable>


        <!-- Dialog Tambah/Edit -->
        <Dialog v-model:visible="courseDialog" header="Form Mata Pelajaran" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Kode Mata Pelajaran</label>
                <InputText v-model="formCourse.kd_mapel" required />
                <label>Nama Mata Pelajaran</label>
                <InputText v-model="formCourse.nama_mapel" required />
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="courseDialog = false" />
                <Button label="Simpan" icon="pi pi-check" @click="saveCourse" :disabled="loading" />
            </template>
        </Dialog>

        <!-- Dialog Konfirmasi Hapus -->
        <Dialog v-model:visible="deleteDialog" header="Konfirmasi Hapus" :modal="true" :style="{ width: '400px' }">
            <div>Yakin ingin menghapus mata pelajaran <b>{{ selectedCourse?.name }}</b>?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteCourse" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="deleteSelectedDialog" header="Konfirmasi Hapus" :modal="true"
            :style="{ width: '400px' }">
            <div>Yakin ingin menghapus <b>{{ selectedCourses.length }}</b> mata pelajaran terpilih?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteSelectedDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteSelectedCourses"
                    :disabled="loading" />
            </template>
        </Dialog>
    </div>
</template>
