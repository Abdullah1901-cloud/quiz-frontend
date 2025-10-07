<script setup>
import { ref, onMounted, computed } from 'vue';
import { FilterMatchMode } from '@primevue/core/api';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from '@/stores/auth';
import { classData } from '@/stores/classes';
import { teachersData } from '@/stores/teacher';
import Skeleton from 'primevue/skeleton';
import Dropdown from 'primevue/dropdown';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'Asia/Jakarta';
const selectedFile = ref(null);
const Class = classData();
const Teacher = teachersData();
const auth = useAuthStore();
const toast = useToast();
const classes = ref([]);
const teachers = ref([]);
const loading = ref(false);
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const selectedClasses = ref([]);
const deleteSelectedDialog = ref(false);
const deleteDialog = ref(false);
const selectedClass = ref(null);
const updateSelectedDialog = ref(false);
const bulkUpdateForm = ref({
    wali_kelas: null,
});
const classDialog = ref(false);
const isEdit = ref(false);
const formClass = ref({
    class_name: '',
    wali_kelas: null,
});
onMounted(async () => {
    if (auth.user?.role === "administrator") {
        loading.value = true;
        try {
            await Class.fetchClasses();
            classes.value = Class.classes;

            await Teacher.fetchTeachers();
            teachers.value = Teacher.teachers;
        } catch (err) {
            console.log(err);
        } finally {
            console.log("Teacher: ", teachers.value);
            console.log("Class : ", classes.value);
            loading.value = false;
        }
    }
});
function openUpdateSelected() {
    if (!selectedClasses.value.length) return;
    const sample = selectedClasses.value[0];
    bulkUpdateForm.value = {
        wali_kelas: sample.wali_kelas,
    };
    updateSelectedDialog.value = true;
}

async function updateSelectedClasses() {
    loading.value = true;
    try {
        for (const kelas of selectedClasses.value) {
            await Class.updateClass(kelas.id, {
                class_name: kelas.name,
                wali_kelas: bulkUpdateForm.value.wali_kelas,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });
        }
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Kelas berhasil diperbarui', life: 3000 });
        await Class.fetchClasses();
        classes.value = Class.classes;
        updateSelectedDialog.value = false;
        selectedClasses.value = [];
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memperbarui data', life: 3000 });
    } finally {
        loading.value = false;
    }
}

function confirmDeleteSelected() {
    if (!selectedClass.value.length) {
        toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Tidak ada kelas yang dipilih', life: 3000 });
        return;
    }
    deleteSelectedDialog.value = true;
}
async function deleteSelectedClasses() {
    loading.value = true;
    try {
        for (const kelas of selectedClasses.value) {
            await Class.deleteClass(kelas.id);
        }
        await Class.fetchClasses();
        classes.value = Class.classes;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Semua kelas terpilih berhasil dihapus', life: 3000 });
    } catch (err) {
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal menghapus sebagian kelas', life: 3000 });
    } finally {
        deleteSelectedDialog.value = false;
        selectedClasses.value = [];
        loading.value = false;
    }
}
function openNewClass() {
    isEdit.value = false;
    formClass.value = {
        class_name: '', wali_kelas: null
    };
    classDialog.value = true;
}

function openEditClass(kelas) {
    isEdit.value = true;
    formClass.value = { ...kelas };
    classDialog.value = true;
}
async function saveClass() {
    loading.value = true;
    try {
        if (!formClass.value.class_name || !formClass.value.wali_kelas) {
            toast.add({ severity: 'warn', summary: 'Peringatan', detail: 'Harap lengkapi data', life: 3000 });
            return;
        }

        if (isEdit.value) {
            console.log("Update data kelas...");
            await Class.updateClass(formClass.value.id, {
                ...formClass.value,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });
        } else {
            console.log("Menambah data Kelass...");
            const response = await Class.addClass({
                ...formClass.value,
                created_by: auth.user.user_id,
                updated_by: auth.user.user_id,
                updated_by_role: auth.user.role
            });

            const classId = response?.data?.id || formClass.value.id;
            console.log("ID Kelas baru:", classId);
        }

        toast.add({ severity: 'success', summary: 'Berhasil', detail: isEdit.value ? 'Data kelas diupdate' : 'Data kelas ditambahkan', life: 3000 });
        await Class.fetchClasses();
        classes.value = Class.classes;
        await new Promise(resolve => setTimeout(resolve, 300));
        classDialog.value = false;
    } catch (err) {
        console.error("Gagal simpan:", err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
    } finally {
        loading.value = false;
    }
}


function confirmDeleteClass(kelas) {
    selectedClass.value = kelas;
    deleteDialog.value = true;
}

async function deleteClass() {
    loading.value = true;
    try {
        console.log("id: ", selectedClass.value.id);
        await Class.deleteClass(selectedClass.value.id);
        await Class.fetchClasses(); // refresh data
        classes.value = Class.classes;
        toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Data kelas dihapus', life: 3000 });
    } catch (err) {
        console.log(err);
        toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal hapus kelas', life: 3000 });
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
                    <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewClass" />
                    <Button label="Delete Selected" icon="pi pi-trash" severity="danger"
                        :disabled="!selectedClasses.length" @click="confirmDeleteSelected" />
                    <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                        :disabled="!selectedClasses.length" @click="openUpdateSelected" />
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
                        <Button label="New" icon="pi pi-plus" severity="secondary" @click="openNewClass"
                            class="w-full mb-2" />
                        <Button label="Delete Selected" icon="pi pi-trash" severity="danger" class="w-full mb-2"
                            :disabled="!selectedClasses.length" @click="confirmDeleteSelected" />
                        <Button label="Update Selected" icon="pi pi-pencil" severity="info"
                            :disabled="!selectedClasses.length" @click="openUpdateSelected" class="w-full mb-2" />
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
        <DataTable v-else v-model:selection="selectedClasses" :value="classes" dataKey="id"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            :paginator="true" :rows="10" :filters="filters" :rowsPerPageOptions="[5, 10, 25]"
            currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} kelas">

            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Kelola Kelas</h4>
                    <IconField>
                        <InputIcon><i class="pi pi-search" /></InputIcon>
                        <InputText v-model="filters['global'].value" placeholder="Search..." />
                    </IconField>
                </div>
            </template>

            <!-- ✅ Kolom selection -->
            <Column selectionMode="multiple" style="width: 3rem" />

            <!-- ✅ Kolom utama -->
            <Column field="id" header="ID" sortable />
            <Column field="class_name" header="Kelas" sortable />
            <Column field="waliKelasGuru.name" header="Wali Kelas" sortable>
                <template #body="row">
                    {{ row.data.waliKelasGuru?.name || '-' }}
                </template>
            </Column>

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
                    <Button icon="pi pi-pencil" @click="openEditClass(slotProps.data)" class="mr-2" />
                    <Button icon="pi pi-trash" severity="danger" @click="confirmDeleteClass(slotProps.data)" />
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
        <Dialog v-model:visible="classDialog" header="Form Kelas" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama Kelas</label>
                <InputText v-model="formClass.class_name" required />
                <label>Wali Kelas</label>
                <Select v-model="formClass.wali_kelas" :options="teachers" optionLabel="name" optionValue="user_id"
                    placeholder="Pilih Wali Kelas" />
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="classDialog = false" />
                <Button label="Simpan" icon="pi pi-check" @click="saveClass" :disabled="loading" />
            </template>
        </Dialog>

        <!-- Dialog Konfirmasi Hapus -->
        <Dialog v-model:visible="deleteDialog" header="Konfirmasi Hapus" :modal="true" :style="{ width: '400px' }">
            <div>Yakin ingin menghapus kelas <b>{{ selectedClass?.name }}</b>?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteClass" :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="deleteSelectedDialog" header="Konfirmasi Hapus" :modal="true"
            :style="{ width: '400px' }">
            <div>Yakin ingin menghapus <b>{{ selectedClass.length }}</b> kelas terpilih?</div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="deleteSelectedDialog = false" />
                <Button label="Hapus" icon="pi pi-check" severity="danger" @click="deleteSelectedClasses"
                    :disabled="loading" />
            </template>
        </Dialog>
        <Dialog v-model:visible="updateSelectedDialog" header="Update Kelas Terpilih" :modal="true"
            :style="{ width: '450px' }">
            <div class="flex flex-col gap-3">
                <label>Nama Kelas(tidak dapat diubah)</label>
                <InputText :value="selectedClasses[0]?.class_name" disabled />

                <label>Wali Kelas</label>
                <Dropdown v-model="bulkUpdateForm.wali_kelas" :options="teachers" optionLabel="name" optionValue="user_id" placeholder="Pilih Wali Kelas" />
                <p class="text-sm text-gray-600">
                    Perubahan akan diterapkan ke <b>{{ selectedClasses.length }}</b> kelas terpilih.
                </p>
            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="updateSelectedDialog = false" />
                <Button label="Update" icon="pi pi-check" @click="updateSelectedClasses" :disabled="loading" />
            </template>
        </Dialog>

    </div>
</template>
