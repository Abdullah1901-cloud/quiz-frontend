<script setup>
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from "@/stores/auth";
import { onMounted, ref, computed } from "vue";
import { studentsData } from '@/stores/student';
import { teachersData } from '@/stores/teacher';
import { adminsData } from '@/stores/administrator';
import { classData } from '@/stores/classes';
import { useUiStore } from "@/stores/ui";
import Skeleton from 'primevue/skeleton';
import * as XLSX from 'xlsx';
import axios from 'axios'

const studentStore = studentsData();
const adminStore = adminsData();
const classStore = classData();
const classes = ref(null);
const teacherStore = teachersData();
const uiStore = useUiStore();
const toast = useToast();
const auth = useAuthStore();
const users = ref([]);
const loading = ref(false);
const selectedStudentFile = ref(null);
const selectedAdminFile = ref(null);
const selectedTeacherFile = ref(null);
const studentDialog = ref(false);
const adminDialog = ref(false);
const teacherDialog = ref(false);
const MAX_FILE_SIZE_MB = 2;
const failedUploads = ref([]);
const failedUploadsDialog = ref(false);
const excelStudents = ref([]);
const isImporting = ref(false);
const progressValue = ref(0);
const currentBatch = ref(0);
const totalBatches = ref(0);
const isSuperAdmin = ref(false);

onMounted(async () => {
    try {
        await auth.fetchUsers();
        if(auth.user.is_superadmin) isSuperAdmin.value = true;
        users.value = auth.users;
        await classStore.fetchClasses();
        classes.value = classStore.classes;
        console.log(auth.user);
        console.log(classes.value);
    } catch (error) {
        console.error("Gagal mengambil data pengguna:", error);
        users.value = [];
    }
});
const roleLabelMap = computed(() => {
    return roles.value.reduce((acc, curr) => {
        acc[curr.value] = curr.label;
        return acc;
    }, {});
});
const editUserDialog = ref(false);
const selectedRoleFilter = ref(null);
const editUser = ref({
    user_id: '',
    new_user_id: '',
    password: '',
    confirmPassword: '',
    role: '',
});
const newUser = ref({
    user_id: '',
    password: '',
    confirmPassword: '',
});
function isValidFileExtension(file) {
    const allowedExtensions = ['jpg', 'jpeg', 'png'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    return allowedExtensions.includes(fileExtension);
}
function onStudentFileChangeAdvanced(event) {
    const file = event.files?.[0];
    if (file) {
        console.log("File dipilih:", file);
        selectedStudentFile.value = file;
    }
}
function onTeacherFileChangeAdvanced(event) {
    const file = event.files?.[0];
    if (file) {
        console.log("File dipilih:", file);
        selectedTeacherFile.value = file;
    }
}
function onAdminFileChangeAdvanced(event) {
    const file = event.files?.[0];
    if (file) {
        console.log("File dipilih:", file);
        selectedAdminFile.value = file;
    }
}
const formStudent = ref({
    id: null,
    name: '',
    class_id: null,
    pure_point: 0,
    badge_point: 0,
    level: 1,
    is_active: 1,
    streak_count: 0,
});
const resetAllForms = () => {
    newUser.value = {
        user_id: '',
        password: '',
        confirmPassword: '',
    }
    formStudent.value = {
        id: null,
        name: '',
        class_id: null,
        pure_point: 0,
        badge_point: 0,
        level: 1,
        is_active: 1,
        streak_count: 0,
    };
    formTeacher.value = {
        id: null,
        name: '',
    };
    formAdmin.value = {
        id: null,
        name: '',
        email: null,
        phone_number: null,
        position: null,
        is_superadmin: 0,
    };
    selectedStudentFile.value = null;
    selectedTeacherFile.value = null;
    selectedAdminFile.value = null;
}
async function uploadStudentPhoto(studentId) {
    console.log("Selected file saat simpan:", selectedStudentFile.value);
    if (!selectedStudentFile.value) {
        console.warn("Tidak ada file yang dipilih.");
        return;
    }

    const formData = new FormData();
    formData.append('photo', selectedStudentFile.value);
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
function openNewStudent() {
    resetAllForms();
    selectedStudentFile.value = null;
    formStudent.value = {
        id: null, name: '', user_id: null, class_id: null, pure_point: 0, level: 1, is_active: 1, streak: 0, badge_point: 0
    };
    studentDialog.value = true;
}
async function saveStudent() {
    try {
        if (!formStudent.value.name || !newUser.value.user_id || !formStudent.value.class_id) {
            toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Harap lengkapi data', life: 3000 });
            return;
        }

        if (selectedStudentFile.value && !isValidFileExtension(selectedStudentFile.value)) {
            console.warn("Format salah");
            return;
        }
        if (selectedStudentFile.value && selectedStudentFile.value.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            console.warn("Ukuran file terlalu besar");
            return;
        }
        console.log("Menambah data siswa...");
        const response = await studentStore.addStudent({
            ...formStudent.value,
            ...newUser.value,
            created_by: auth.user.user_id,
            updated_by: auth.user.user_id,
            updated_by_role: auth.user.role
        });

        const studentId = response?.data?.id || formStudent.value.id;
        console.log("ID siswa baru:", studentId);

        if (selectedStudentFile.value && studentId) {
            await uploadStudentPhoto(studentId);
        }
        await auth.fetchUsers(); // refresh data
        users.value = auth.users;
        studentDialog.value = false;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Akun Siswa Berhasil Ditambahkan', life: 3000 });

    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    }
}
const handleImportExcelStudent = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet);

        // ubah semua password jadi string
        excelStudents.value = json.map((row) => ({
            ...row,
            password: String(row.password),
            confirmPassword: String(row.confirmPassword),
            user_id: String(row.user_id),
            created_by: auth.user.user_id,
            updated_by: auth.user.user_id,
            updated_by_role: auth.user.role
        }));

        toast.add({
            severity: "info",
            summary: "File dibaca",
            detail: `${excelStudents.value.length} data siap diimport`,
            life: 3000,
        });
    };
    reader.readAsArrayBuffer(file);
};
const importStudents = async () => {
  if (excelStudents.value.length === 0)
    return toast.add({
      severity: "warn",
      summary: "Tidak ada data Excel",
      detail: "Silakan pilih file terlebih dahulu",
    });

  isImporting.value = true;
  progressValue.value = 0;

  const batchSize = 50; // 🧩 jumlah siswa per request
  const total = excelStudents.value.length;
  totalBatches.value = Math.ceil(total / batchSize);

  try {
    for (let i = 0; i < total; i += batchSize) {
      currentBatch.value = Math.floor(i / batchSize) + 1;
      const batch = excelStudents.value.slice(i, i + batchSize);

      await axios.post('/students/imports',
        { students: batch },
        { withCredentials: true }
      );

      // Update progress bar
      progressValue.value = Math.round(((i + batchSize) / total) * 100);
    }

    toast.add({
      severity: "success",
      summary: "Import Berhasil",
      detail: `${total} siswa berhasil ditambahkan`,
      life: 4000,
    });
    await auth.fetchUsers(); // refresh data
    users.value = auth.users;
  } catch (err) {
    console.error("Import gagal:", err);
    toast.add({
      severity: "error",
      summary: "Gagal Import",
      detail: err.response?.data?.message || err.message,
      life: 4000,
    });
  } finally {
    isImporting.value = false;
    progressValue.value = 100;
  }
};
const formTeacher = ref({
    id: null,
    name: '',
});
function openNewTeacher() {
    resetAllForms();
    selectedTeacherFile.value = null;
    formTeacher.value = {
        id: null, name: '', user_id: null,
    };
    teacherDialog.value = true;
}
async function uploadTeacherPhoto(teacherId) {
    console.log("Selected file saat simpan:", selectedTeacherFile.value);
    if (!selectedTeacherFile.value) {
        console.warn("Tidak ada file yang dipilih.");
        return;
    }

    const formData = new FormData();
    formData.append('photo', selectedTeacherFile.value);
    formData.append('role', 'teacher');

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
    try {
        if (!formTeacher.value.name || !newUser.value.user_id) {
            toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Harap lengkapi data', life: 3000 });
            return;
        }

        if (selectedTeacherFile.value && !isValidFileExtension(selectedTeacherFile.value)) {
            console.warn("Format salah");
            return;
        }
        if (selectedTeacherFile.value && selectedTeacherFile.value.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            console.warn("Ukuran file terlalu besar");
            return;
        }
        console.log("Menambah data Guru...");
        const response = await teacherStore.addTeacher({
            ...formTeacher.value,
            ...newUser.value,
            created_by: auth.user.user_id,
            updated_by: auth.user.user_id,
            updated_by_role: auth.user.role
        });

        const teacherId = response?.data?.id || formTeacher.value.id;
        console.log("ID guru baru:", teacherId);

        if (selectedTeacherFile.value && teacherId) {
            await uploadTeacherPhoto(teacherId);
        }

        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Akun Guru Berhasil Ditambahkan', life: 3000 });
        await auth.fetchUsers(); // refresh data
        users.value = auth.users;
        teacherDialog.value = false;
    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    }
}
const formAdmin = ref({
    id: null,
    name: '',
    email: null,
    phone_number: null,
    position: null,
    is_superadmin: 0,
});
function openNewAdmin() {
    resetAllForms();
    selectedAdminFile.value = null;
    formAdmin.value = {
        id: null, name: '', user_id: null, email: '', phone_number: '', position: '', is_superadmin: 0
    };
    adminDialog.value = true;
}
const newUserDialog = ref(false);
const roles = computed(() => {
    const base = [
        { label: 'Guru', value: 'teacher' },
        { label: 'Siswa', value: 'student' }
    ];
    if (auth.user?.is_superadmin) {
        base.unshift({ label: 'Administrator', value: 'administrator' });
    }
    return base;
});
async function uploadAdminPhoto(adminId) {
    console.log("Selected file saat simpan:", selectedAdminFile.value);
    if (!selectedAdminFile.value) {
        console.warn("Tidak ada file yang dipilih.");
        return;
    }

    const formData = new FormData();
    formData.append("photo", selectedAdminFile.value);
    formData.append('role', 'administrator');

    try {
        const response = await axios.patch(`/administrator/photo/${adminId}`, formData, {
            headers: { "Content-Type": "multipart/form-data" }
        });
        console.log("Upload berhasil:", response.data);
    } catch (err) {
        console.error("Upload foto gagal:", err);
        throw err; // biar catch di saveStudent bisa mendeteksi
    }
}
async function saveAdmin() {
    loading.value = true;
    try {
        await auth.fetchUser();
        if (!formAdmin.value.name || !newUser.value.user_id || !formAdmin.value.name || !formAdmin.value.email || !formAdmin.value.phone_number || !formAdmin.value.position) {
            toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Harap lengkapi data', life: 3000 });
            return;
        }

        if (selectedAdminFile.value && !isValidFileExtension(selectedAdminFile.value)) {
            console.warn("Format salah");
            return;
        }
        if (selectedAdminFile.value && selectedAdminFile.value.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            console.warn("Ukuran file terlalu besar");
            return;
        }
        console.log("Menambah data admin...");
        const response = await adminStore.addAdmin({
            ...formAdmin.value,
            ...newUser.value,
            created_by: auth.user.user_id,
            updated_by: auth.user.user_id,
            updated_by_role: auth.user.role
        });

        const adminId = response?.data?.id || formAdmin.value.id;
        console.log("ID admin baru:", adminId);

        if (selectedAdminFile.value && adminId) {
            await uploadAdminPhoto(adminId);
        }

        await auth.fetchUsers(); // refresh data
        users.value = auth.users;
        adminDialog.value = false;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Data admin ditambahkan', life: 3000 });
    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    } finally {
        loading.value = false;
    }
}
function openNewUser() {
    newUser.value = { user_id: '', password: '', role: '', confirmPassword: '' };
    newUserDialog.value = true;
}
const deleteUsersDialog = ref(false);
const dt = ref();
const selectedUser = ref(null);
const selectedUsers = ref([]);
const filteredRoles = computed(() => {
    let filtered = users.value;

    // Hapus administrator dari daftar kalau bukan superadmin
    if (auth.user?.role === 'administrator' && !auth.user?.is_superadmin) {
        filtered = filtered.filter(user => user.role !== 'administrator');
    }

    if (!selectedRoleFilter.value || selectedRoleFilter.value === 'ALL') {
        return filtered;
    }

    return filtered.filter(u => u.role === selectedRoleFilter.value);
});

const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const deleteUserDialog = ref(false);

function openEditUserDialog(user) {
    editUser.value = {
        uuid: user.uuid,      // gunakan UUID untuk referensi update
        user_id: user.user_id,
        password: '',         // kosongkan password
        confirmPassword: '',  // kosongkan confirm password
        role: user.role,
    };
    editUserDialog.value = true;
}

function confirmDeleteUser(user) {
    selectedUser.value = user;
    deleteUserDialog.value = true;
}
async function updateUser() {
    loading.value = true;
    if (!editUser.value.user_id || !editUser.value.role) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'User ID dan Role harus diisi', life: 3000 });
        return;
    }

    // Kalau password diisi, cek confirmPassword
    if (editUser.value.password) {
        if (editUser.value.password !== editUser.value.confirmPassword) {
            toast.add({ severity: 'error', summary: 'Error', detail: 'Password dan Konfirmasi Password tidak cocok', life: 3000 });
            return;
        }
    }

    try {
        await auth.updateUser(editUser.value.uuid, {
            user_id: editUser.value.user_id,
            password: editUser.value.password || null, // kirim null kalau kosong
            confirmPassword: editUser.value.confirmPassword || null,
            role: editUser.value.role,
            created_by: auth.user.user_id,
            updated_by: auth.user.user_id,
            updated_by_role: auth.user.role, // tambahkan role untuk audit trail
        });

        await auth.fetchUsers(); // refresh data
        users.value = auth.users;

        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'User berhasil diupdate', life: 3000 });
        editUserDialog.value = false;
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal update user', life: 3000 });
    } finally {
        loading.value = false;
    }
}


async function createUser() {
    loading.value = true;
    const password = newUser.value.password.trim();
    const confirmPassword = newUser.value.confirmPassword.trim();
    console.log("Password:", password);
    console.log("Confirm Password:", confirmPassword);

    if (!newUser.value.user_id || !password || !confirmPassword || !newUser.value.role) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Semua field harus diisi', life: 3000 });
        return;
    }

    if (password !== confirmPassword) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Password dan Konfirmasi Password tidak cocok', life: 3000 });
        return;
    }

    try {
        await auth.addUser({
            user_id: newUser.value.user_id,
            password,
            confirmPassword,
            role: newUser.value.role,
            created_by: auth.user.user_id,
            updated_by: auth.user.user_id,
            updated_by_role: auth.user.role, // tambahkan role untuk audit trail
        });
        users.value = auth.users;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'User berhasil ditambahkan', life: 3000 });
        newUserDialog.value = false;
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: auth.error || 'Gagal menambahkan user', life: 3000 });
    } finally {
        loading.value = false;
    }
}


async function deleteUser() {
    loading.value = true;
    try {
        await auth.deleteUser(selectedUser.value.uuid);
        users.value = auth.users;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'User berhasil dihapus', life: 3000 });
        deleteUserDialog.value = false;
        selectedUser.value = null;
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: auth.error || 'Gagal menghapus user', life: 3000 });
    } finally {
        loading.value = false;
    }
}

async function deleteSelectedUsers() {
    loading.value = true;
    try {
        for (const user of selectedUsers.value) {
            await auth.deleteUser(user.uuid);
        }
        users.value = auth.users;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Semua user terpilih berhasil dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal menghapus sebagian user', life: 3000 });
    } finally {
        deleteUsersDialog.value = false;
        selectedUsers.value = [];
        loading.value = false;
    }
}

function confirmDeleteSelected() {
    if (!selectedUsers.value.length) {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Tidak ada user yang dipilih', life: 3000 });
        return;
    }
    deleteUsersDialog.value = true;
}
</script>

<template>
    <div>
        <div class="card">
            <Toolbar class="mb-6 relative">
                <template #start>
                    <!-- Toolbar desktop -->
                    <div class="hidden lg:flex gap-2 items-center">
                        <Button icon="pi pi-plus" label="Tambah Akun" @click="$refs.newAccount.toggle($event)"
                            outlined />
                        <Popover ref="newAccount">
                            <div class="flex flex-col gap-3 w-64">
                                <!-- Filter Kelas -->
                                <Button label="Siswa" severenity="secondary" @click="openNewStudent" outlined />
                                <Button label="Guru" severenity="secondary" @click="openNewTeacher" outlined />
                                <Button label="Admin" severenity="secondary" @click="openNewAdmin" outlined />
                            </div>
                        </Popover>
                        <Button label="Delete" icon="pi pi-trash" severity="secondary" @click="confirmDeleteSelected"
                            :disabled="!selectedUsers || !selectedUsers.length" />
                        <Select v-model="selectedRoleFilter"
                            :options="[{ label: 'Semua Role', value: 'ALL' }, ...roles]" optionLabel="label"
                            optionValue="value" placeholder="Filter Role" class="w-48" />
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
                            <Button icon="pi pi-plus" label="Tambah Akun" @click="$refs.newAccount.toggle($event)"
                                class="w-full mb-2" />
                            <Popover ref="newAccount">
                                <div class="flex flex-col gap-3 w-64">
                                    <!-- Filter Kelas -->
                                    <Button label="Siswa" severenity="secondary" @click="openNewStudent" />
                                    <Button label="Guru" severenity="secondary" @click="openNewTeacher" />
                                    <Button v-if="isSuperAdmin" label="Admin" severenity="secondary" @click="openNewAdmin" />
                                </div>
                            </Popover>
                            <Button label="Delete selected" class="w-full mb-2" icon="pi pi-trash" severity="danger"
                                @click="confirmDeleteSelected" :disabled="!selectedUsers || !selectedUsers.length" />
                            <Select v-model="selectedRoleFilter"
                                :options="[{ label: 'Semua Role', value: 'ALL' }, ...roles]" optionLabel="label"
                                optionValue="value" placeholder="Filter Role" class="w-full" />
                        </div>
                    </div>
                </template>
            </Toolbar>
            <!-- ✅ Loading Skeleton -->
            <div v-if="auth.loading" class="space-y-4">
                <Skeleton width="30%" height="2rem" class="rounded" />
                <Skeleton v-for="n in 8" :key="n" width="100%" height="2.5rem" class="rounded" />
            </div>
            <!-- ✅ Table tampil kalau sudah selesai loading -->
            <DataTable v-else ref="dt" v-model:selection="selectedUsers" :value="filteredRoles" dataKey="user_id"
                :paginator="true" :rows="10" :filters="filters"
                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
                :rowsPerPageOptions="[5, 10, 25]"
                currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} akun">
                <template #header>
                    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                        <h4 class="m-0">Kelola Akun</h4>
                        <IconField>
                            <InputIcon><i class="pi pi-search" /></InputIcon>
                            <InputText v-model="filters['global'].value" placeholder="Search..." />
                        </IconField>
                    </div>
                </template>
                <Column selectionMode="multiple" style="width: 3rem" :exportable="false"></Column>
                <Column field="user_id" header="User ID" sortable style="min-width: 12rem"></Column>
                <Column field="role" header="Role" style="min-width: 12rem">
                    <template #body="slotProps">
                        <span>
                            {{ roleLabelMap[slotProps.data.role] || slotProps.data.role }}
                            <span v-if="slotProps.data.role === 'administrator' && slotProps.data.is_superadmin">
                                (Super Admin)
                            </span>
                        </span>
                    </template>
                </Column>
                <Column header="Dibuat Oleh">
                    <template #body="slotProps">
                        {{ slotProps.data.created_by || '-' }}
                    </template>
                </Column>
                <Column header="Diubah Oleh">
                    <template #body="slotProps">
                        {{ slotProps.data.updated_by || '-' }} ( {{ slotProps.data.updated_by_role || '-' }} )
                    </template>
                </Column>
                <Column header="Action" :exportable="false" style="min-width: 12rem">
                    <template #body="slotProps">
                        <Button icon="pi pi-trash" outlined rounded severity="danger"
                            @click="confirmDeleteUser(slotProps.data)" />
                        <Button icon="pi pi-pencil" outlined rounded class="mr-2" label="Edit"
                            @click="openEditUserDialog(slotProps.data)" />
                    </template>
                </Column>
                <template #empty>
                    <div class="text-center text-gray-500 p-4">
                        <i class="pi pi-search text-4xl mb-2" />
                        <div>Data tidak ditemukan</div>
                    </div>
                </template>
            </DataTable>
        </div>

        <Dialog v-model:visible="deleteUserDialog" :style="{ width: '450px' }" header="Konfirmasi Hapus" :modal="true">
            <div class="flex items-center gap-4">
                <i class="pi pi-exclamation-triangle !text-3xl text-red-500" />
                <span>Apakah Anda yakin ingin menghapus <b>{{ selectedUser?.user_id }}</b>?</span>
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteUserDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteUser" :disabled="loading" />
            </template>
        </Dialog>

        <Dialog v-model:visible="deleteUsersDialog" :style="{ width: '450px' }" header="Konfirmasi Hapus" :modal="true">
            <div class="flex items-center gap-4">
                <i class="pi pi-exclamation-triangle !text-3xl text-red-500" />
                <span>Apakah Anda yakin ingin menghapus <b>{{ selectedUsers.length }}</b> pengguna terpilih?</span>
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteUsersDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteSelectedUsers"
                    :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="newUserDialog" :style="{ width: '450px' }" header="Tambah User Baru" :modal="true">
            <div class="flex flex-col gap-4">
                <div>
                    <label class="block font-bold mb-2">User ID</label>
                    <InputText v-model="newUser.user_id" required autofocus />
                </div>
                <div>
                    <label class="block font-bold mb-2">Password</label>
                    <InputText v-model="newUser.password" type="password" required />
                </div>
                <div>
                    <label class="block font-bold mb-2">Konfirmasi Password</label>
                    <InputText v-model="newUser.confirmPassword" type="password" required />
                </div>
                <div>
                    <label class="block font-bold mb-2">Role</label>
                    <Select v-model="newUser.role" :options="roles" optionLabel="label" optionValue="value"
                        placeholder="Pilih Role" />
                </div>
            </div>
            <template #footer>
                <Button label="Cancel" icon="pi pi-times" text @click="newUserDialog = false" />
                <Button label="Save" icon="pi pi-check" @click="createUser" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="studentDialog" header="Form Siswa" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label class="p-button p-component cursor-pointer">
                    <i class="pi pi-file-excel mr-2"></i>
                    <span>Import Excel</span>
                    <input type="file" accept=".xlsx,.xls" class="hidden" @change="handleImportExcelStudent" />
                </label>
                <Button label="Upload" icon="pi pi-upload" @click="importStudents" :disabled="isImporting" />
                <div v-if="isImporting" class="mb-3">
                    <ProgressBar :value="progressValue" :showValue="true" />
                    <p class="text-sm text-gray-600 mt-1">
                        Mengupload batch {{ currentBatch }} dari {{ totalBatches }}
                    </p>
                </div>
                <label>Nama</label>
                <InputText v-model="formStudent.name" required autofocus />
                <label>User ID</label>
                <InputText v-model="newUser.user_id" required />
                <label>Password</label>
                <InputText v-model="newUser.password" type="password" required />
                <label>Konfirmasi Password</label>
                <InputText v-model="newUser.confirmPassword" type="password" required />
                <label>Kelas</label>
                <Select v-model="formStudent.class_id" :options="classes" optionLabel="class_name" optionValue="id"
                    placeholder="Pilih Kelas" />
                <label>Status</label>
                <FileUpload name="foto" :showUploadButton="false" :showCancelButton="false"
                    @select="onStudentFileChangeAdvanced" accept="image/*" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024"
                    chooseLabel="Pilih Foto">
                    <template #empty>
                        <span>Seret atau pilih file foto siswa</span>
                    </template>
                </FileUpload>
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="studentDialog = false" />
                <Button label="Simpan" icon="pi pi-check" @click="saveStudent" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="teacherDialog" header="Form Guru" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama</label>
                <InputText v-model="formTeacher.name" required autofocus />
                <label>User ID</label>
                <InputText v-model="newUser.user_id" required />
                <label>Password</label>
                <InputText v-model="newUser.password" type="password" required />
                <label>Konfirmasi Password</label>
                <InputText v-model="newUser.confirmPassword" type="password" required />
                <label>Foto</label>
                <FileUpload name="foto" :showUploadButton="false" :showCancelButton="false"
                    @select="onTeacherFileChangeAdvanced" accept="image/*" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024"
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
        <Dialog v-model:visible="adminDialog" header="Form Admin" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama</label>
                <InputText v-model="formAdmin.name" required autofocus />
                <label>User ID</label>
                <InputText v-model="newUser.user_id" required />
                <label>Password</label>
                <InputText v-model="newUser.password" type="password" required />
                <label>Konfirmasi Password</label>
                <InputText v-model="newUser.confirmPassword" type="password" required />
                <label>Posisi</label>
                <InputText v-model="formAdmin.position" />
                <label>Super Admin</label>
                <Select v-model="formAdmin.is_superadmin"
                    :options="[{ label: 'Ya', value: 1 }, { label: 'Tidak', value: 0 }]" optionLabel="label"
                    optionValue="value" placeholder="Pilih Hak Akses" />
                <label>Email</label>
                <InputText v-model="formAdmin.email" />
                <label>No Telepon</label>
                <InputText v-model="formAdmin.phone_number" />
                <label>Foto</label>
                <!-- Upload foto -->
                <FileUpload name="foto" :showUploadButton="false" :showCancelButton="false"
                    @select="onAdminFileChangeAdvanced" accept="image/*" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024"
                    chooseLabel="Pilih Foto">
                    <template #empty>
                        <span>Seret atau pilih file foto admin</span>
                    </template>
                </FileUpload>

            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="adminDialog = false" />
                <Button label="Simpan" icon="pi pi-check" @click="saveAdmin" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="editUserDialog" :style="{ width: '450px' }" header="Edit User" :modal="true">
            <div class="flex flex-col gap-4">
                <div>
                    <label class="block font-bold mb-2">User ID</label>
                    <InputText v-model="editUser.user_id" required autofocus />
                </div>
                <div>
                    <label class="block font-bold mb-2">Password (Opsional)</label>
                    <InputText v-model="editUser.password" type="password" />
                </div>
                <div>
                    <label class="block font-bold mb-2">Konfirmasi Password</label>
                    <InputText v-model="editUser.confirmPassword" type="password" />
                </div>
                <div>
                    <label class="block font-bold mb-2">Role</label>
                    <Select v-model="editUser.role" :options="roles" optionLabel="label" optionValue="value"
                        placeholder="Pilih Role" />
                </div>
            </div>
            <template #footer>
                <Button label="Cancel" icon="pi pi-times" text @click="editUserDialog = false" />
                <Button label="Update" icon="pi pi-check" @click="updateUser" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="failedUploadsDialog" :style="{ width: '450px' }" header="Gagal Upload" :modal="true">
            <DataTable :value="failedUploads" :paginator="true" :rows="5" class="p-datatable-sm">
                <Column field="name" header="Nama"></Column>
                <Column field="user_id" header="User ID"></Column>
                <Column field="error" header="Error"></Column>
            </DataTable>
            <template #footer>
                <Button label="OK" icon="pi pi-check" @click="failedUploadsDialog = false" />
            </template>
        </Dialog>
    </div>
</template>
<style scoped>
.p-progressbar {
  height: 20px;
  border-radius: 10px;
}
</style>