<script setup>
import { ref, onMounted, computed } from 'vue';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from '@/stores/auth';
import { adminsData } from '@/stores/administrator';
import Skeleton from 'primevue/skeleton';
import Dropdown from 'primevue/dropdown';
import dayjs from 'dayjs';
import axios from 'axios';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

const auth = useAuthStore();
dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'Asia/Jakarta';
const selectedFile = ref(null);
const Admin = adminsData()
const toast = useToast();
const admins = ref([]);
const users = ref([]);
const currentPhotoUrl = ref(null);
const loading = ref(false);
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const selectedAdmins = ref([]);
const deleteSelectedDialog = ref(false);
const deleteDialog = ref(false);
const selectedAdmin = ref(null);
const expandedRows = ref([]);
const updateSelectedDialog = ref(false);
const bulkUpdateForm = ref({
    is_active: 1,
    is_superadmin: 0,
});
const adminDialog = ref(false);
const isEdit = ref(false);
const formAdmin = ref({
    id: null,
    name: '',
    user_id: null,
    email: null,
    phone_number: null,
    position: null,
    is_superadmin: 0,
    is_active: 1
});
const MAX_FILE_SIZE_MB = 2;
onMounted(async () => {
    await auth.fetchUser();
    if (auth.user?.role === "administrator" && auth.user?.is_superadmin) {
        loading.value = true;
        try {            
            await Admin.fetchAdmins();
            admins.value = Admin.admins;

            await Admin.fetchUsers();
            users.value = Admin.users;
        } catch (err) {
            console.log(err);
        } finally {
            console.log("Admins: ", admins.value);
            console.log("Users with Admin Role: ", users.value);
            loading.value = false;
        }
    }
});
const getPhotoUrl = (photoPath) => {
    return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};

const onRowExpand = (event) => {
    toast.add({ severity: 'info', summary: 'Admin Expanded', detail: event.data.name, life: 3000 });
};
const onRowCollapse = (event) => {
    toast.add({ severity: 'success', summary: 'Admin Collapsed', detail: event.data.name, life: 3000 });
};
function openUpdateSelected() {
    if (!selectedAdmins.value.length) return;
    const sample = selectedAdmins.value[0];
    bulkUpdateForm.value = {
        is_active: sample.is_active,
        is_superadmin: sample.is_superadmin
    };
    updateSelectedDialog.value = true;
}

async function updateSelectedAdmins() {
    loading.value = true;
    try {
        for (const admin of selectedAdmins.value) {
            await Admin.updateAdmin(admin.user_id, {
                id: admin.id,
                name: admin.name,
                email: admin.email,
                phone_number: admin.phone_number,
                position: admin.position,
                is_active: bulkUpdateForm.value.is_active,
                is_superadmin: bulkUpdateForm.value.is_superadmin,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });
        }
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Admin berhasil diperbarui', life: 3000 });
        await Admin.fetchAdmins();
        admins.value = Admin.admins;
        updateSelectedDialog.value = false;
        selectedAdmins.value = [];
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memperbarui data', life: 3000 });
    } finally {
        loading.value = false;
    }
}

function confirmDeleteSelected() {
    if (!selectedAdmins.value.length) {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Tidak ada admin yang dipilih', life: 3000 });
        return;
    }
    deleteSelectedDialog.value = true;
}
async function deleteSelectedAdmins() {
    loading.value = true;
    try {
        for (const admin of selectedAdmins.value) {
            await Admin.deleteAdmin(admin.user_id);
        }
        await Admin.fetchAdmins();
        admins.value = Admin.admins;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Semua admin terpilih berhasil dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal menghapus sebagian admin', life: 3000 });
    } finally {
        deleteSelectedDialog.value = false;
        selectedAdmins.value = [];
        loading.value = false;
    }
}

function isValidFileExtension(file) {
    const allowedExtensions = ['jpg', 'jpeg', 'png'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    return allowedExtensions.includes(fileExtension);
}


function openNewAdmin() {
    isEdit.value = false;
    selectedFile.value = null;
    currentPhotoUrl.value = null;
    formAdmin.value = {
        id: null, name: '', user_id: null, email: '', phone_number: '', position: '', is_active: 1, is_superadmin: 0
    };
    adminDialog.value = true;
}

function openEditAdmin(admin) {
    isEdit.value = true;
    selectedFile.value = null;
    formAdmin.value = { ...admin };
    currentPhotoUrl.value = getPhotoUrl(admin.photo);
    adminDialog.value = true;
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
        if (!formAdmin.value.id) return;

        loading.value = true;
        await axios.delete(`/administrator/photo/${formAdmin.value.id}`);
        await Admin.fetchAdmins();
        admins.value = Admin.admins;

        toast.add({
            severity: 'success',
            summary: 'Berhasil',
            detail: 'Foto berhasil dihapus',
            life: 3000
        });

        adminDialog.value = false;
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

async function uploadPhoto(adminId) {
    console.log("Selected file saat simpan:", selectedFile.value);
    if (!selectedFile.value) {
        console.warn("Tidak ada file yang dipilih.");
        return;
    }

    const formData = new FormData();
    formData.append("photo", selectedFile.value);
    formData.append('role','administrator');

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
        if (!formAdmin.value.name || !formAdmin.value.user_id || !formAdmin.value.name || !formAdmin.value.email || !formAdmin.value.phone_number || !formAdmin.value.position) {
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
            console.log("Update data admin...");
            await Admin.updateAdmin(formAdmin.value.user_id, {
                ...formAdmin.value,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            if (selectedFile.value) {
                await uploadPhoto(formAdmin.value.id || formAdmin.value.user_id);
            }
        } else {
            console.log("Menambah data admin...");
            const response = await Admin.addAdmin({
                ...formAdmin.value,
                created_by: auth.user.user_id,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            const adminId = response?.data?.id || formAdmin.value.id;
            console.log("ID admin baru:", adminId);

            if (selectedFile.value && adminId) {
                await uploadPhoto(adminId);
            }
        }

        toast.add({ severity: 'success', summary: 'Berhasil', detail: isEdit.value ? 'Data admin diupdate' : 'Data admin ditambahkan', life: 3000 });
        await Admin.fetchAdmins();
        admins.value = Admin.admins;
        await Admin.fetchUsers();
        users.value = Admin.users;
        adminDialog.value = false;

    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    } finally {
        loading.value = false;
    }
}


function confirmDeleteAdmin(admin) {
    selectedAdmin.value = admin;
    deleteDialog.value = true;
}

async function deleteAdmin() {
    loading.value = true;
    try {
        await auth.fetchUser();
        console.log("user_id: ", selectedAdmin.value.user_id);
        await Admin.deleteAdmin(selectedAdmin.value.user_id);
        await Admin.fetchAdmins(); // refresh data
        admins.value = Admin.admins;
        await Admin.fetchUsers();
        users.value = Admin.users;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Data admin dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal hapus admin', life: 3000 });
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
                    <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewAdmin" />
                    <Button label="Delete Selected" icon="pi pi-trash" severity="danger"
                        :disabled="!selectedAdmins || !selectedAdmins.length" @click="confirmDeleteSelected" />
                    <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                        :disabled="!selectedAdmins || !selectedAdmins.length" @click="openUpdateSelected" />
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
                        <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewAdmin"
                            class="w-full mb-2" />
                        <Button label="Delete Selected" icon="pi pi-trash" severity="danger" class="w-full mb-2"
                            :disabled="!selectedAdmins || !selectedAdmins.length" @click="confirmDeleteSelected" />
                        <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                            :disabled="!selectedAdmins || !selectedAdmins.length" @click="openUpdateSelected"
                            class="w-full mb-2" />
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
        <DataTable v-else v-model:selection="selectedAdmins" v-model:expandedRows="expandedRows"
            @rowExpand="onRowExpand" @rowCollapse="onRowCollapse" :value="admins" dataKey="user_id"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            :paginator="true" :rows="10" :filters="filters" :rowsPerPageOptions="[5, 10, 25]"
            currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} admin">
            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Kelola Admin</h4>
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
                        <img v-if="slotProps.data.photo" :src="getPhotoUrl(slotProps.data.photo)" alt="Foto Admin"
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
            <Column field="is_superadmin" header="Super Admin" sortable>
                <template #body="slotProps">
                    <Tag :value="slotProps.data.is_superadmin ? 'Ya' : 'Tidak'"
                        :severity="slotProps.data.is_superadmin ? 'success' : 'danger'" />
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
                    <Button icon="pi pi-pencil" @click="openEditAdmin(slotProps.data)" class="mr-2" />
                    <Button icon="pi pi-trash" severity="danger" @click="confirmDeleteAdmin(slotProps.data)" />
                </template>
            </Column>
            <!-- ✅ Expandable detail -->
            <template #expansion="slotProps">
                <div class="p-4">
                    <h5>Detail Admin: {{ slotProps.data.name }}</h5>
                    <DataTable :value="[slotProps.data]">
                        <Column header="Posisi">
                            <template #body="row">
                                {{ row.data.position }}
                            </template>
                        </Column>
                        <Column header="Email">
                            <template #body="row">
                                {{ row.data.email }}
                            </template>
                        </Column>
                        <Column header="No Telepon">
                            <template #body="row">
                                {{ row.data.phone_number }}
                            </template>
                        </Column>
                        <Column header="Tanggal Dibuat">
                            <template #body="row">
                                {{ formatDate(row.data.created_at) }}
                            </template>
                        </Column>
                        <Column header="Tanggal Diubah">
                            <template #body="row">
                                {{ formatDate(row.data.updated_at) }}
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
        <Dialog v-model:visible="adminDialog" header="Form Admin" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama</label>
                <InputText v-model="formAdmin.name" required />
                <label>User ID</label>
                <Select v-model="formAdmin.user_id" :options="users" optionLabel="user_id" optionValue="user_id"
                    :disabled="isEdit" placeholder="Pilih User ID" />
                <label>Posisi</label>
                <InputText v-model="formAdmin.position" />
                <label>Status</label>
                <Select v-model="formAdmin.is_active"
                    :options="[{ label: 'Aktif', value: 1 }, { label: 'Non-Aktif', value: 0 }]" optionLabel="label"
                    optionValue="value" placeholder="Pilih Status" />
                <label>Super Admin</label>
                <Select v-model="formAdmin.is_superadmin"
                    :options="[{ label: 'Ya', value: 1 }, { label: 'Tidak', value: 0 }]" optionLabel="label"
                    optionValue="value" placeholder="Pilih Hak Akses" />
                <label>Email</label>
                <InputText v-model="formAdmin.email" />
                <label>No Telepon</label>
                <InputText v-model="formAdmin.phone_number" />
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
                        <span>Seret atau pilih file foto admin</span>
                    </template>
                </FileUpload>

            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="adminDialog = false" />
                <Button label="Simpan" icon="pi pi-check" @click="saveAdmin" :disabled="loading" />
            </template>
        </Dialog>

        <!-- Dialog Konfirmasi Hapus -->
        <Dialog v-model:visible="deleteDialog" header="Konfirmasi Hapus" :modal="true" :style="{ width: '400px' }">
            <div>Yakin ingin menghapus admin <b>{{ selectedAdmin?.name }}</b>?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteAdmin" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="deleteSelectedDialog" header="Konfirmasi Hapus" :modal="true"
            :style="{ width: '400px' }">
            <div>Yakin ingin menghapus <b>{{ selectedAdmins.length }}</b> siswa terpilih?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteSelectedDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteSelectedAdmins"
                    :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="updateSelectedDialog" header="Update Admin Terpilih" :modal="true"
            :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama (tidak dapat diubah)</label>
                <InputText :value="selectedAdmins[0]?.name" disabled />

                <label>User ID (tidak dapat diubah)</label>
                <InputText :value="selectedStudents[0]?.user_id" disabled />

                <label>Email (tidak dapat diubah)</label>
                <InputText :value="selectedAdmins[0]?.email" disabled />

                <label>No Telepon (tidak dapat diubah)</label>
                <InputText :value="selectedAdmins[0]?.phone_number" disabled />

                <label>Posisi (tidak dapat diubah)</label>
                <InputText :value="selectedAdmins[0]?.position" disabled />

                <label>Status</label>
                <InputNumber v-model="bulkUpdateForm.is_active" />
                <label>Super Admin</label>
                <InputNumber v-model="bulkUpdateForm.is_superadmin" />

                <p class="text-sm text-gray-600">
                    Perubahan akan diterapkan ke <b>{{ selectedAdmins.length }}</b> admin terpilih.
                </p>
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="updateSelectedDialog = false" />
                <Button label="Update" icon="pi pi-check" @click="updateSelectedAdmins" :disabled="loading" />
            </template>
        </Dialog>

    </div>
</template>
