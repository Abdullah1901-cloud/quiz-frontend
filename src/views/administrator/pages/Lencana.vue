<script setup>
import { onMounted, ref } from 'vue';
import axios from 'axios';
import { useToast } from 'primevue/usetoast';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useConfirm } from 'primevue/useconfirm';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import id from 'dayjs/locale/id';
dayjs.extend(utc);
dayjs.extend(timezone);
const TIMEZONE = 'Asia/Jakarta';

const toast = useToast();
const authStore = useAuthStore();
const uiStore = useUiStore();
const confirm = useConfirm();
const lencana = ref(null);
const openEditDialog = ref(false);
const selectedBadge = ref(null);
const selectedFile = ref(null);
const MAX_FILE_SIZE_MB = 2;

onMounted(async () => {
    try {
        await authStore.fetchUser();
        const response = await axios.get('get-all-badges', {
            withCredentials: true
        })
        lencana.value = response.data;
        console.log(lencana.value);
    } catch (error) {
        console.log(error);
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memuat data user.', life: 3000 });
    } finally {
        console.log('Selesai memuat data lencana');
        console.log(lencana.value);
    }
});

function formatDate(dateStr) {
    return dateStr
        ? dayjs.utc(dateStr).tz(TIMEZONE).format('DD/MM/YYYY HH:mm')
        : '-';
}
const getPhotoUrl = (photoPath) => {
    return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};
function openEditBadge(badge) {
    selectedBadge.value = { ...badge }; // Buat salinan objek untuk diedit
    openEditDialog.value = true;
}
function onFileChangeAdvanced(event) {
    const file = event.files?.[0];
    if (file) {
        console.log("File dipilih:", file);
        selectedFile.value = file;
    }
}
async function editBadge() {
    try {
        uiStore.showLoading();
        await authStore.fetchUser();
        const formData = new FormData();
        formData.append('point_value', selectedBadge.value.point_value);
        formData.append('description', selectedBadge.value.description);
        console.log('Selected File:', selectedFile.value);
        console.log('Selected Badge ID:', selectedBadge.value.id);
        if (selectedFile.value) {
            formData.append('image', selectedFile.value);
        }
        console.log('Form Data:', formData);
        await axios.patch(`/edit-badge/${selectedBadge.value.id}`, formData, {
            withCredentials: true,
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        toast.add({ severity: 'success', summary: 'Success', detail: 'Lencana berhasil diperbarui.', life: 3000 });
    } catch (error) {
        console.log(error);
        toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal memperbarui lencana.', life: 3000 });
    } finally {
        uiStore.hideLoading();
        openEditDialog.value = false;
        // Refresh data lencana
        const response = await axios.get('get-all-badges', {
            withCredentials: true
        })
        lencana.value = response.data;
    }
}

</script>

<template>
    <div class="card">
        <!-- Skeleton Loading -->
        <div v-if="uiStore.loading" class="space-y-2">
            <Skeleton width="30%" height="2rem" class="rounded" />
            <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
        </div>

        <DataTable v-else :scrollable="true" :value="lencana" dataKey="id">
            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Lencana</h4>
                </div>
            </template>
            <!-- ✅ Kolom utama -->
            <Column field="name" header="Nama" sortable />
            <Column header="Gambar">
                <template #body="slotProps">
                    <div class="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center">
                        <img :src="getPhotoUrl(slotProps.data.image)" alt="Gambar Badge"
                            class="w-full h-full object-cover" />
                    </div>
                </template>
            </Column>
            <Column field="description" header="Deskripsi" sortable />
            <Column field="point_value" header="Point" sortable />
            <Column field="created_by" header="Dibuat Oleh" sortable />
            <Column field="updated_by" header="Diubah Oleh" sortable />
            <Column field="created_at" header="Dibuat Pada" sortable>
                <template #body="slotProps">
                    {{ formatDate(slotProps.data.created_at) }}
                </template>
            </Column>
            <Column field="updated_at" header="Diubah Pada" sortable>
                <template #body="slotProps">
                    {{ formatDate(slotProps.data.updated_at) }}
                </template>
            </Column>
            <Column header="Aksi">
                <template #body="slotProps">
                    <Button icon="pi pi-pencil" severity="warning" @click="openEditBadge(slotProps.data)" />
                </template>
            </Column>
            <template #empty>
                <div class="text-center text-gray-500 p-4">
                    <i class="pi pi-search text-4xl mb-2" />
                    <div>Data tidak ditemukan</div>
                </div>
            </template>
        </DataTable>
        <Dialog v-model:visible="openEditDialog" header="Edit Lencana" :modal="true" :style="{ width: '450px' }">
            <div class="flex flex-col gap-3 my-3">
                <FloatLabel variant="on">
                    <InputText v-model="selectedBadge.name" id="name"  class="w-full" disabled />
                    <label for="name">Nama Lencana</label>
                </FloatLabel>
                <FloatLabel variant="on">
                    <InputNumber v-model="selectedBadge.point_value" id="point_value" :min="1" class="w-full" />
                    <label for="point_value">Point</label>
                </FloatLabel>
                <FloatLabel variant="on">
                    <Textarea v-model="selectedBadge.description" id="description" autoResize rows="3" class="w-full" />
                    <label for="description">Deskripsi</label>
                </FloatLabel>

                <!-- Preview foto jika sedang edit dan ada foto -->
                <div v-if="selectedBadge.image" class="flex items-center gap-3">
                    <img :src="getPhotoUrl(selectedBadge.image)" class="w-20 h-20 object-cover rounded" />
                </div>

                <!-- Upload foto -->
                <FileUpload name="image" :showUploadButton="false" :showCancelButton="false"
                    @select="onFileChangeAdvanced" accept="image/*" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024"
                    chooseLabel="Pilih Gambar">
                    <template #empty>
                        <span>Seret atau pilih file gambar lencana</span>
                    </template>
                </FileUpload>

            </div>
            <template #footer>
                <Button label="Batal" icon="pi pi-times" text @click="openEditDialog = false" />
                <Button label="Simpan" icon="pi pi-check" @click="editBadge" :disabled="uiStore.loading" />
            </template>
        </Dialog>
    </div>
</template>