<script setup>
import { ref, onMounted, computed } from 'vue';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from '@/stores/auth';
import { studentsData } from '@/stores/student';
import { classData } from '@/stores/classes';
import Skeleton from 'primevue/skeleton';
import Dropdown from 'primevue/dropdown';
import dayjs from 'dayjs';
import axios from 'axios';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { useConfirm } from "primevue/useconfirm";
dayjs.extend(utc);
dayjs.extend(timezone);

const confirm = useConfirm();
const TIMEZONE = 'Asia/Jakarta';
const selectedFile = ref(null);
const Student = studentsData()
const Class = classData();
const auth = useAuthStore();
const toast = useToast();
const students = ref([]);
const users = ref([]);
const classes = ref([]);
const currentPhotoUrl = ref(null);
const loading = ref(false);
const isPointReset = ref(false);
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const selectedStudents = ref([]);
const deleteSelectedDialog = ref(false);
const selectedClassFilter = ref(null);
const deleteDialog = ref(false);
const studentDetailDialog = ref(false);
const selectedStudent = ref(null);
const expandedRows = ref([]);
const updateSelectedDialog = ref(false);
const bulkUpdateForm = ref({
    class_id: null,
    pure_point: 0,
    badge_point: 0,
    level: 1,
    is_active: 1,
    reset_point: false
});
const studentDialog = ref(false);
const isEdit = ref(false);
const formStudent = ref({
    id: null,
    name: '',
    user_id: null,
    class_id: null,
    pure_point: 0,
    badge_point: 0,
    level: 1,
    is_active: 1,
    streak_count: 0,
    reset_point: false
});
const MAX_FILE_SIZE_MB = 2;
const userRole = ref("student");
onMounted(async () => {
    if (auth.user?.role === "administrator") {
        loading.value = true;
        try {
            await Class.fetchClasses();
            classes.value = Class.classes;

            await Student.fetchStudents();
            students.value = Student.students;

            await Student.fetchUsers();
            users.value = Student.users;
        } catch (err) {
            console.log(err);
        } finally {
            console.log("Student: ", students.value);
            console.log("Class: ", [...classMap.value]);
            console.log("Users with Student Role: ", users.value);
            loading.value = false;
        }
    }
});
const getPhotoUrl = (photoPath) => {
    return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};
const filteredStudents = computed(() => {
    if (!selectedClassFilter.value || selectedClassFilter.value === 'ALL') {
        return students.value;
    }
    return students.value.filter(s => s.class_id === selectedClassFilter.value);
});
const classMap = computed(() => {
    return new Map(classes.value.map(c => [c.id, c.class_name]));
});
const onRowExpand = (event) => {
    toast.add({ severity: 'info', summary: 'Siswa Expanded', detail: event.data.name, life: 3000 });
};
function openStudentDetail(student) {
    selectedStudent.value = student;
    studentDetailDialog.value = true;
}
const onRowCollapse = (event) => {
    toast.add({ severity: 'success', summary: 'Siswa Collapsed', detail: event.data.name, life: 3000 });
};
function openUpdateSelected() {
    if (!selectedStudents.value.length) return;
    const sample = selectedStudents.value[0];
    bulkUpdateForm.value = {
        class_id: sample.class_id,
        is_active: sample.is_active,
        reset_point: sample.reset_point
    };
    updateSelectedDialog.value = true;
}

async function updateSelectedStudents() {
    loading.value = true;
    try {
        for (const student of selectedStudents.value) {
            await Student.updateStudent(student.user_id, {
                id: student.id,
                name: student.name,
                class_id: bulkUpdateForm.value.class_id,
                reset_point: bulkUpdateForm.value.reset_point,
                is_active: bulkUpdateForm.value.is_active,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });
        }
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Siswa berhasil diperbarui', life: 3000 });
        await Student.fetchStudents();
        students.value = Student.students;
        updateSelectedDialog.value = false;
        selectedStudents.value = [];
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memperbarui data', life: 3000 });
    } finally {
        loading.value = false;        
    }
}

function confirmDeleteSelected() {
    if (!selectedStudents.value.length) {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Tidak ada siswa yang dipilih', life: 3000 });
        return;
    }
    deleteSelectedDialog.value = true;
}
const resetPoints = () => {
    if (!isPointReset.value) {        
        confirm.require({
            message: 'Anda yakin ingin mereset pencapaian siswa?Tindakan ini akan menghapus seluruh perolehan poin siswa mulai dari poin murni dan poin badge, level, dan juga streak. Tindakan ini tidak dapat dibatalkan setelah menyimpan perubahan.',
            header: 'Reset Point',
            icon: 'pi pi-info-circle',
            rejectLabel: 'Batal',
            rejectProps: {
                label: 'Batal',
                severity: 'secondary',
                outlined: true
            },
            acceptProps: {
                label: 'Reset',
                severity: 'danger'
            },
            accept: () => {
                try {
                    isPointReset.value = true;
                    if(isEdit.value) {
                        formStudent.value.reset_point = true;
                    }
                    bulkUpdateForm.value.reset_point = true;
                    toast.add({ severity: 'info', summary: 'Poin Akan Direset', detail: 'Poin akan direset setelah disimpan.', life: 3000 });
                } catch (err) {
                    console.error(err);
                    toast.add({ severity: 'error', summary: 'Gagal', detail: `Gagal Reset |${err}|`, life: 3000 });
                }
            },
            reject: () => {
                isPointReset.value = false;
            }
        });
    } else {
        isPointReset.value = false;
        if(isEdit.value){
            formStudent.value.reset_point = false;
        }
        bulkUpdateForm.value.reset_point = false;
    }
};
async function deleteSelectedStudents() {
    loading.value = true;
    try {
        for (const student of selectedStudents.value) {
            await Student.deleteStudent(student.user_id);
        }
        await Student.fetchStudents();
        students.value = Student.students;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Semua siswa terpilih berhasil dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal menghapus sebagian siswa', life: 3000 });
    } finally {
        deleteSelectedDialog.value = false;
        selectedStudents.value = [];
        loading.value = false;
    }
}

function isValidFileExtension(file) {
    const allowedExtensions = ['jpg', 'jpeg', 'png'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    return allowedExtensions.includes(fileExtension);
}


function openNewStudent() {
    isEdit.value = false;
    selectedFile.value = null;
    currentPhotoUrl.value = null;
    formStudent.value = {
        id: null, name: '', user_id: null, class_id: null, pure_point: 0, level: 1, is_active: 1, streak: 0, badge_point: 0, reset_point: false
    };
    studentDialog.value = true;
}

function openEditStudent(student) {
    isEdit.value = true;
    selectedFile.value = null;
    formStudent.value = { ...student };
    currentPhotoUrl.value = getPhotoUrl(student.photo);
    studentDialog.value = true;
}

function onFileChangeAdvanced(event) {
    const file = event.files?.[0];
    if (file) {
        console.log("File dipilih:", file);
        selectedFile.value = file;
    }
}
async function deletePhoto() {
    try {
        if (!formStudent.value.id) return;

        loading.value = true;
        await axios.delete(`/students/photo/${formStudent.value.id}`);
        await Student.fetchStudents();
        students.value = Student.students;

        toast.add({
            severity: 'success',
            summary: 'Berhasil',
            detail: 'Foto berhasil dihapus',
            life: 3000
        });

        studentDialog.value = false;
    } catch (err) {
        console.error(err);
        toast.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Gagal menghapus foto',
            life: 3000
        });
    } finally {
        loading.value = false;
    }
}

async function uploadPhoto(studentId) {
    console.log("Selected file saat simpan:", selectedFile.value);
    if (!selectedFile.value) {
        console.warn("Tidak ada file yang dipilih.");
        return;
    }

    const formData = new FormData();
    formData.append('photo', selectedFile.value);
    formData.append('role', 'student');

    try {
        const response = await axios.patch(`/students/photo/${studentId}`, formData, {
            headers: { "Content-Type": "multipart/form-data" }
        });
        console.log("Upload berhasil:", response.data);
    } catch (err) {
        console.error("Upload foto gagal:", err);
        throw err; // biar catch di saveStudent bisa mendeteksi
    }
}



async function saveStudent() {
    loading.value = true;
    try {
        if (!formStudent.value.name || !formStudent.value.user_id || !formStudent.value.class_id) {
            toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Harap lengkapi data', life: 3000 });
            return;
        }

        if (selectedFile.value && !isValidFileExtension(selectedFile.value)) {
            console.warn("Format salah");
            return;
        }
        if (selectedFile.value && selectedFile.value.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            console.warn("Ukuran file terlalu besar");
            return;
        }

        if (isEdit.value) {
            console.log("Update data siswa...");
            await Student.updateStudent(formStudent.value.user_id, {
                ...formStudent.value,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            if (selectedFile.value) {
                await uploadPhoto(formStudent.value.id);
            }
        } else {
            console.log("Menambah data siswa...");
            const response = await Student.addStudent({
                ...formStudent.value,
                created_by: auth.user.user_id,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            const studentId = response?.data?.id || formStudent.value.id;
            console.log("ID siswa baru:", studentId);

            if (selectedFile.value && studentId) {
                await uploadPhoto(studentId);
            }
        }

        await Student.fetchStudents();
        students.value = Student.students;

        await Student.fetchUsers();
        users.value = Student.users;
        studentDialog.value = false;
        if(isPointReset.value){
            isPointReset.value = false;
        }
        toast.add({ severity: 'success', summary: 'Berhasil', detail: isEdit.value ? 'Data siswa diupdate' : 'Data siswa ditambahkan', life: 3000 });

    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    } finally {

        loading.value = false;
    }
}


function confirmDeleteStudent(student) {
    selectedStudent.value = student;
    deleteDialog.value = true;
}

async function deleteStudent() {
    loading.value = true;
    try {
        console.log("user_id: ", selectedStudent.value.user_id);
        await Student.deleteStudent(selectedStudent.value.user_id);
        await Student.fetchStudents(); // refresh data
        students.value = Student.students;
        await Student.fetchUsers();
        users.value = Student.users;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Data siswa dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal hapus siswa', life: 3000 });
    } finally {
        deleteDialog.value = false;
        loading.value = false;
    }
}
function getInitials(name) {
    if (!name) return '?';
    return name.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

// Buat warna konsisten berdasarkan user_id
function getColorFromId(id) {
    const colors = ['#6B7280', '#2563EB', '#16A34A', '#D97706', '#DC2626', '#9333EA'];
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

function cancelUpdate() {
    studentDialog.value = false
    isPointReset.value = false;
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
                    <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewStudent" />
                    <Button label="Delete Selected" icon="pi pi-trash" severity="danger"
                        :disabled="!selectedStudents.length" @click="confirmDeleteSelected" />
                    <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                        :disabled="!selectedStudents.length" @click="openUpdateSelected" />
                    <!-- Dropdown filter kelas -->
                    <Select v-model="selectedClassFilter"
                        :options="[{ id: 'ALL', class_name: 'Semua Kelas' }, ...classes]" optionLabel="class_name"
                        optionValue="id" placeholder="Filter Kelas" class="w-48" />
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
                        <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewStudent"
                            class="w-full mb-2" />
                        <Button label="Delete Selected" icon="pi pi-trash" severity="danger" class="w-full mb-2"
                            :disabled="!selectedStudents.length" @click="confirmDeleteSelected" />
                        <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                            :disabled="!selectedStudents.length" @click="openUpdateSelected" class="w-full mb-2" />
                        <!-- Dropdown filter kelas -->
                        <Select v-model="selectedClassFilter"
                            :options="[{ id: 'ALL', class_name: 'Semua Kelas' }, ...classes]" optionLabel="class_name"
                            optionValue="id" placeholder="Filter Kelas" class="w-48" />
                    </div>
                </div>
            </template>
        </Toolbar>

        <!-- Skeleton Loading -->
        <div v-if="loading" class="space-y-2">
            <Skeleton width="30%" height="2rem" class="rounded" />
            <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
        </div>

        <!-- Tabel Siswa -->
        <DataTable v-else v-model:selection="selectedStudents" v-model:expandedRows="expandedRows"
            @rowExpand="onRowExpand" @rowCollapse="onRowCollapse" :value="filteredStudents" dataKey="user_id"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            :paginator="true" :rows="10" :filters="filters" :rowsPerPageOptions="[5, 10, 25]"
            currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} siswa">
            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Kelola Siswa</h4>
                    <IconField>
                        <InputIcon><i class="pi pi-search" /></InputIcon>
                        <InputText v-model="filters['global'].value" placeholder="Search..." />
                    </IconField>
                </div>
            </template>
            <!-- ✅ Kolom selection dan expander -->
            <Column selectionMode="multiple" style="width: 3rem" />

            <!-- ✅ Kolom utama -->
            <Column field="name" header="Nama" sortable />
            <Column header="Foto">
                <template #body="slotProps">
                    <div class="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center"
                        :style="{ backgroundColor: getColorFromId(slotProps.data.user_id) }">
                        <img v-if="slotProps.data.photo" :src="getPhotoUrl(slotProps.data.photo)" alt="Foto Siswa"
                            class="w-full h-full object-cover" />
                        <span v-else class="text-white font-bold uppercase text-lg">
                            {{ getInitials(slotProps.data.name) }}
                        </span>
                    </div>
                </template>
            </Column>
            <Column field="user_id" header="User ID" sortable />
            <Column field="class_id" header="Kelas">
                <template #body="slotProps">
                    {{ classMap.get(Number(slotProps.data.class_id)) || '-' }}
                </template>
            </Column>
            <Column header="Wali Kelas">
                <template #body="slotProps">
                    {{ slotProps.data.wali_kelas?.waliKelasGuru?.name || '-' }}
                </template>
            </Column>
            <Column field="is_active" header="Status" sortable>
                <template #body="slotProps">
                    <Tag :value="slotProps.data.is_active ? 'Aktif' : 'Non-Aktif'"
                        :severity="slotProps.data.is_active ? 'success' : 'danger'" />
                </template>
            </Column>
            <Column header="Aksi">
                <template #body="slotProps">
                    <Button icon="pi pi-eye" severity="info" class="mr-2" @click="openStudentDetail(slotProps.data)" />
                    <Button icon="pi pi-pencil" @click="openEditStudent(slotProps.data)" class="mr-2" />
                    <Button icon="pi pi-trash" severity="danger" @click="confirmDeleteStudent(slotProps.data)" />
                </template>
            </Column>
            <template #empty>
                <div class="text-center text-gray-500 p-4">
                    <i class="pi pi-search text-4xl mb-2" />
                    <div>Data tidak ditemukan</div>
                </div>
            </template>
        </DataTable>

        <Dialog v-model:visible="studentDetailDialog" header="Detail Siswa" :modal="true" :style="{ width: '500px' }">
            <div class="flex flex-col gap-3">
                <div class="flex flex-col items-center mb-4">
                    <div class="w-24 h-24 rounded-full overflow-hidden mb-2">
                        <img v-if="selectedStudent?.photo" :src="getPhotoUrl(selectedStudent.photo)"
                            class="w-full h-full object-cover" />
                        <div v-else
                            class="w-full h-full flex items-center justify-center bg-gray-400 text-white text-xl font-bold">
                            {{ getInitials(selectedStudent?.name) }}
                        </div>
                    </div>
                    <h3 class="text-lg font-bold">{{ selectedStudent?.name }}</h3>
                    <p class="text-gray-500">{{ selectedStudent?.user_id }}</p>
                </div>

                <div class="space-y-2">
                    <p><b>Kelas:</b> {{ selectedStudent?.wali_kelas?.class_name || '-' }}</p>
                    <p><b>Wali Kelas:</b> {{ selectedStudent?.wali_kelas?.waliKelasGuru?.name || '-' }}</p>
                    <p><b>Status:</b> {{ selectedStudent?.is_active ? 'Aktif' : 'Non-Aktif' }}</p>
                    <p><b>Level:</b> {{ selectedStudent?.level }}</p>
                    <p><b>Streak:</b> {{ selectedStudent?.streak_count }}</p>
                    <p><b>Total Point:</b> {{ selectedStudent?.total_points }}</p>
                    <p><b>Point Murni:</b> {{ selectedStudent?.pure_point }}</p>
                    <p><b>Point Badge:</b> {{ selectedStudent?.badge_point }}</p>
                    <p><b>Dibuat Oleh:</b> {{ selectedStudent?.created_by }} pada tanggal {{ formatDate(selectedStudent?.created_at)}}</p>
                    <p><b>Diubah Oleh:</b> {{ selectedStudent?.updated_by }} ({{ selectedStudent?.updated_by_role }}) pada tanggal {{ formatDate(selectedStudent?.updated_at)}}</p>
                </div>
            </div>
        </Dialog>

        <!-- Dialog Tambah/Edit -->
        <Dialog v-model:visible="studentDialog" header="Form Siswa" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama</label>
                <InputText v-model="formStudent.name" required />
                <label>User ID</label>
                <Select v-model="formStudent.user_id" :options="users" optionLabel="user_id" optionValue="user_id"
                    :disabled="isEdit" placeholder="Pilih User ID" />
                <label>Kelas</label>
                <Select v-model="formStudent.class_id" :options="classes" optionLabel="class_name" optionValue="id"
                    placeholder="Pilih Kelas" />
                <div v-if="isEdit" class="flex flex-col gap-3">
                    <label>Level</label>
                    <InputNumber v-model="formStudent.level" inputId="level":disabled="isEdit" />
                    <label>Point Murni</label>
                    <InputNumber v-model="formStudent.pure_point" inputId="pure_point" :disabled="isEdit" />
                    <label>Point Badge</label>
                    <InputNumber v-model="formStudent.badge_point" inputId="badge_point" :disabled="isEdit" />
                    <Button :label="isPointReset ? 'Batalkan' : 'Reset Point'"
                        :icon="isPointReset ? 'pi pi-times' : 'pi pi-refresh'" severity="danger" @click="resetPoints" />
                </div>
                <label>Status</label>
                <Select v-model="formStudent.is_active"
                    :options="[{ label: 'Aktif', value: 1 }, { label: 'Non-Aktif', value: 0 }]" optionLabel="label"
                    optionValue="value" placeholder="Pilih Status" />
                <label>Foto</label>

                <!-- Preview foto jika sedang edit dan ada foto -->
                <div v-if="isEdit && currentPhotoUrl" class="flex items-center gap-3">
                    <img :src="currentPhotoUrl" class="w-20 h-20 object-cover rounded" />
                    <Button label="Hapus Foto" icon="pi pi-trash" severity="danger" @click="deletePhoto"
                        :disabled="loading" />
                </div>

                <!-- Upload foto -->
                <FileUpload name="foto" :showUploadButton="false" :showCancelButton="false"
                    @select="onFileChangeAdvanced" accept="image/*" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024"
                    chooseLabel="Pilih Foto">
                    <template #empty>
                        <span>Seret atau pilih file foto siswa</span>
                    </template>
                </FileUpload>

            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="cancelUpdate" />
                <Button label="Simpan" icon="pi pi-check" @click="saveStudent" :disabled="loading" />
            </template>
        </Dialog>

        <!-- Dialog Konfirmasi Hapus -->
        <Dialog v-model:visible="deleteDialog" header="Konfirmasi Hapus" :modal="true" :style="{ width: '400px' }">
            <div>Yakin ingin menghapus siswa <b>{{ selectedStudent?.name }}</b>?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteStudent" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="deleteSelectedDialog" header="Konfirmasi Hapus" :modal="true"
            :style="{ width: '400px' }">
            <div>Yakin ingin menghapus <b>{{ selectedStudents.length }}</b> siswa terpilih?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteSelectedDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteSelectedStudents"
                    :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="updateSelectedDialog" header="Update Siswa Terpilih" :modal="true"
            :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama (tidak dapat diubah)</label>
                <InputText :value="selectedStudents[0]?.name" disabled />

                <label>User ID (tidak dapat diubah)</label>
                <InputText :value="selectedStudents[0]?.user_id" disabled />

                <label>Kelas</label>
                <Select v-model="bulkUpdateForm.class_id" :options="classes" optionLabel="class_name" optionValue="id"
                    placeholder="Pilih Kelas" />

                <div class="flex flex-col gap-3">
                    <label>Level</label>
                    <InputNumber v-model="formStudent.level" inputId="level" disabled />
                    <label>Point Murni</label>
                    <InputNumber v-model="formStudent.pure_point" inputId="pure_point" disabled />
                    <label>Point Badge</label>
                    <InputNumber v-model="formStudent.badge_point" inputId="badge_point" disabled />
                    <Button :label="isPointReset ? 'Batalkan' : 'Reset Point'"
                        :icon="isPointReset ? 'pi pi-times' : 'pi pi-refresh'" severity="danger" @click="resetPoints" />
                </div>
                <p class="text-sm text-gray-600">
                    Perubahan akan diterapkan ke <b>{{ selectedStudents.length }}</b> siswa terpilih.
                </p>
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="updateSelectedDialog = false" />
                <Button label="Update" icon="pi pi-check" @click="updateSelectedStudents" :disabled="loading" />
            </template>
        </Dialog>

    </div>
</template>
