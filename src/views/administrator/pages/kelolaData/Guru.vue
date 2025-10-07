<script setup>
import { ref, onMounted, computed } from 'vue';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from '@/stores/auth';
import { teachersData } from '@/stores/teacher';
import Skeleton from 'primevue/skeleton';
import Dropdown from 'primevue/dropdown';
import dayjs from 'dayjs';
import axios from 'axios';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'Asia/Jakarta';
const selectedFile = ref(null);
const Teacher = teachersData()
const auth = useAuthStore();
const toast = useToast();
const teachers = ref([]);
const users = ref([]);
const currentPhotoUrl = ref(null);
const loading = ref(false);
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const selectedTeachers = ref([]);
const deleteSelectedDialog = ref(false);
const deleteDialog = ref(false);
const selectedTeacher = ref(null);
const expandedRows = ref([]);
const updateSelectedDialog = ref(false);
const bulkUpdateForm = ref({
    is_active: 1
});
const teacherDialog = ref(false);
const isEdit = ref(false);
const formTeacher = ref({
    id: null,
    name: '',
    user_id: null,
    is_active: 1
});
const MAX_FILE_SIZE_MB = 2;
const userRole = ref("teacher");
onMounted(async () => {
    if (auth.user?.role === "administrator") {
        loading.value = true;
        try {
            await Teacher.fetchTeachers();
            teachers.value = Teacher.teachers;

            await Teacher.fetchUsers();
            users.value = Teacher.users;
        } catch (err) {
            console.log(err);
        } finally {
            console.log("Teacher: ", teachers.value);
            console.log("Users with Teacher Role: ", users.value);
            loading.value = false;
        }
    }
});
const getPhotoUrl = (photoPath) => {
    return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};

const onRowExpand = (event) => {
    toast.add({ severity: 'info', summary: 'Guru Expanded', detail: event.data.name, life: 3000 });
};
const onRowCollapse = (event) => {
    toast.add({ severity: 'success', summary: 'Guru Collapsed', detail: event.data.name, life: 3000 });
};
function openUpdateSelected() {
    if (!selectedTeachers.value.length) return;
    const sample = selectedTeachers.value[0];
    bulkUpdateForm.value = {
        is_active: sample.is_active
    };
    updateSelectedDialog.value = true;
}

async function updateSelectedTeachers() {
    loading.value = true;
    try {
        for (const teacher of selectedTeachers.value) {
            await Teacher.updateTeacher(teacher.user_id, {
                id: teacher.id,
                name: teacher.name,
                is_active: bulkUpdateForm.value.is_active,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });
        }
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Guru berhasil diperbarui', life: 3000 });
        await Teacher.fetchTeachers();
        teachers.value = Teacher.teachers;
        updateSelectedDialog.value = false;
        selectedTeachers.value = [];
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memperbarui data', life: 3000 });
    } finally {
        loading.value = false;
    }
}

function confirmDeleteSelected() {
    if (!selectedTeachers.value.length) {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Tidak ada guru yang dipilih', life: 3000 });
        return;
    }
    deleteSelectedDialog.value = true;
}
async function deleteSelectedTeachers() {
    loading.value = true;
    try {
        for (const teacher of selectedTeachers.value) {
            await Teacher.deleteTeacher(teacher.user_id);
        }
        await Teacher.fetchTeachers();
        teachers.value = Teacher.teachers;
        await Teacher.fetchUsers();
        users.value = Teacher.users;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Semua guru terpilih berhasil dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal menghapus sebagian guru', life: 3000 });
    } finally {
        deleteSelectedDialog.value = false;
        selectedTeachers.value = [];
        loading.value = false;
    }
}

function isValidFileExtension(file) {
    const allowedExtensions = ['jpg', 'jpeg', 'png'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    return allowedExtensions.includes(fileExtension);
}


function openNewTeacher() {
    isEdit.value = false;
    selectedFile.value = null;
    currentPhotoUrl.value = null;
    formTeacher.value = {
        id: null, name: '', user_id: null, is_active: 1
    };
    teacherDialog.value = true;
}

function openEditTeacher(teacher) {
    isEdit.value = true;
    selectedFile.value = null;
    formTeacher.value = { ...teacher };
    currentPhotoUrl.value = getPhotoUrl(teacher.photo);
    teacherDialog.value = true;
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
        if (!formTeacher.value.id) return;

        loading.value = true;
        await axios.delete(`/teacher/photo/${formTeacher.value.id}`);
        await Teacher.fetchTeachers();
        teachers.value = Teacher.teachers;

        toast.add({
            severity: 'success',
            summary: 'Berhasil',
            detail: 'Foto berhasil dihapus',
            life: 3000
        });

        teacherDialog.value = false;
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

async function uploadPhoto(teacherId) {
    console.log("Selected file saat simpan:", selectedFile.value);
    if (!selectedFile.value) {
        console.warn("Tidak ada file yang dipilih.");
        return;
    }

    const formData = new FormData();
    formData.append('photo', selectedFile.value);
    formData.append('role','teacher');

    try {
        const response = await axios.patch(`/teacher/photo/${teacherId}`, formData, {
            headers: { "Content-Type": "multipart/form-data" }
        });
        console.log("Upload berhasil:", response.data);
    } catch (err) {
        console.error("Upload foto gagal:", err);
        throw err;
    }
}



async function saveTeacher() {
    loading.value = true;
    try {
        if (!formTeacher.value.name || !formTeacher.value.user_id) {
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
            console.log("Update data guru...");
            await Teacher.updateTeacher(formTeacher.value.user_id, {
                ...formTeacher.value,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            if (selectedFile.value) {
                await uploadPhoto(formTeacher.value.id);
            }
        } else {
            console.log("Menambah data Guru...");
            const response = await Teacher.addTeacher({
                ...formTeacher.value,
                created_by: auth.user.user_id,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            const teacherId = response?.data?.id || formTeacher.value.id;
            console.log("ID guru baru:", teacherId);

            if (selectedFile.value && teacherId) {
                await uploadPhoto(teacherId);
            }
        }

        toast.add({ severity: 'success', summary: 'Berhasil', detail: isEdit.value ? 'Data guru diupdate' : 'Data guru ditambahkan', life: 3000 });
        await Teacher.fetchTeachers();
        teachers.value = Teacher.teachers;
        await new Promise(resolve => setTimeout(resolve, 300));
        await Teacher.fetchUsers();
        users.value = Teacher.users;
        teacherDialog.value = false;

    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    } finally {
        
        loading.value = false;
    }
}


function confirmDeleteTeacher(teacher) {
    selectedTeacher.value = teacher;
    deleteDialog.value = true;
}

async function deleteTeacher() {
    loading.value = true;
    try {
        console.log("user_id: ", selectedTeacher.value.user_id);
        await Teacher.deleteTeacher(selectedTeacher.value.user_id);
        await Teacher.fetchTeachers(); // refresh data
        teachers.value = Teacher.teachers;
        await Teacher.fetchUsers();
        users.value = Teacher.users;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Data guru dihapus', life: 3000 });
    } catch (err) {
        console.log(err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal hapus guru', life: 3000 });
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
                    <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewTeacher" />
                    <Button label="Delete Selected" icon="pi pi-trash" severity="danger"
                        :disabled="!selectedTeachers.length" @click="confirmDeleteSelected" />
                    <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                        :disabled="!selectedTeachers.length" @click="openUpdateSelected" />                    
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
                        <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewTeacher"
                            class="w-full mb-2" />
                        <Button label="Delete Selected" icon="pi pi-trash" severity="danger" class="w-full mb-2"
                            :disabled="!selectedTeachers.length" @click="confirmDeleteSelected" />
                        <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                            :disabled="!selectedTeachers.length" @click="openUpdateSelected" class="w-full mb-2" />
                    </div>
                </div>
            </template>
        </Toolbar>

        <!-- Skeleton Loading -->
        <div v-if="loading" class="space-y-2">
            <Skeleton width="30%" height="2rem" class="rounded" />
            <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
        </div>

        <!-- Tabel Guru -->
        <DataTable v-else v-model:selection="selectedTeachers" v-model:expandedRows="expandedRows"
            @rowExpand="onRowExpand" @rowCollapse="onRowCollapse" :value="teachers" dataKey="user_id"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            :paginator="true" :rows="10" :filters="filters" :rowsPerPageOptions="[5, 10, 25]"
            currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} guru">
            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Kelola Guru</h4>
                    <IconField>
                        <InputIcon><i class="pi pi-search" /></InputIcon>
                        <InputText v-model="filters['global'].value" placeholder="Search..." />
                    </IconField>
                </div>
            </template>
            <!-- ✅ Kolom selection dan expander -->
            <Column selectionMode="multiple" style="width: 3rem" />
            <Column expander style="width: 3rem" />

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
            <Column field="is_active" header="Status" sortable>
                <template #body="slotProps">
                    <Tag :value="slotProps.data.is_active ? 'Aktif' : 'Non-Aktif'"
                        :severity="slotProps.data.is_active ? 'success' : 'danger'" />
                </template>
            </Column>
            <Column header="Aksi">
                <template #body="slotProps">
                    <Button icon="pi pi-pencil" @click="openEditTeacher(slotProps.data)" class="mr-2" />
                    <Button icon="pi pi-trash" severity="danger" @click="confirmDeleteTeacher(slotProps.data)" />
                </template>
            </Column>
            <!-- ✅ Expandable detail -->
            <template #expansion="slotProps">
                <div class="p-4">
                    <h5>Detail Guru: {{ slotProps.data.name }}</h5>
                    <DataTable :value="[slotProps.data]">
                        <Column header="Dibuat">
                            <template #body="row">
                                {{ formatDate(row.data.created_at) }}
                            </template>
                        </Column>
                        <Column header="Diubah">
                            <template #body="row">
                                {{ formatDate(row.data.updated_at) }}
                            </template>
                        </Column>
                        <Column header="Dibuat Oleh">
                            <template #body="row">
                                {{ row.data.created_by || '-' }}
                            </template>
                        </Column>
                        <Column header="Diubah Oleh">
                            <template #body="row">
                                {{ row.data.updated_by || '-' }} ( {{ row.data.updated_by_role || '-' }} )
                            </template>
                        </Column>
                    </DataTable>
                </div>
            </template>
            <template #empty>
                <div class="text-center text-gray-500 p-4">
                    <i class="pi pi-search text-4xl mb-2" />
                    <div>Data tidak ditemukan</div>
                </div>
            </template>
        </DataTable>


        <!-- Dialog Tambah/Edit -->
        <Dialog v-model:visible="teacherDialog" header="Form Guru" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama</label>
                <InputText v-model="formTeacher.name" required />
                <label>User ID</label>
                <Select v-model="formTeacher.user_id" :options="users" optionLabel="user_id" optionValue="user_id"
                    :disabled="isEdit" placeholder="Pilih User ID" />                
                <label>Status</label>
                <Select v-model="formTeacher.is_active"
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
                        <span>Seret atau pilih file foto guru</span>
                    </template>
                </FileUpload>

            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="teacherDialog = false" />
                <Button label="Simpan" icon="pi pi-check" @click="saveTeacher" :disabled="loading" />
            </template>
        </Dialog>

        <!-- Dialog Konfirmasi Hapus -->
        <Dialog v-model:visible="deleteDialog" header="Konfirmasi Hapus" :modal="true" :style="{ width: '400px' }">
            <div>Yakin ingin menghapus guru <b>{{ selectedTeacher?.name }}</b>?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteTeacher" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="deleteSelectedDialog" header="Konfirmasi Hapus" :modal="true"
            :style="{ width: '400px' }">
            <div>Yakin ingin menghapus <b>{{ selectedTeachers.length }}</b> guru terpilih?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteSelectedDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteSelectedTeachers"
                    :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="updateSelectedDialog" header="Update Guru Terpilih" :modal="true"
            :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama (tidak dapat diubah)</label>
                <InputText :value="selectedTeachers[0]?.name" disabled />

                <label>User ID (tidak dapat diubah)</label>
                <InputText :value="selectedTeachers[0]?.user_id" disabled />
                <label>Status</label>
                <Dropdown v-model="bulkUpdateForm.is_active"
                    :options="[{ label: 'Aktif', value: 1 }, { label: 'Non-Aktif', value: 0 }]" optionLabel="label"
                    optionValue="value" placeholder="Pilih Status" />
                <p class="text-sm text-gray-600">
                    Perubahan akan diterapkan ke <b>{{ selectedTeachers.length }}</b> guru terpilih.
                </p>
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="updateSelectedDialog = false" />
                <Button label="Update" icon="pi pi-check" @click="updateSelectedTeachers" :disabled="loading" />
            </template>
        </Dialog>

    </div>
</template>
