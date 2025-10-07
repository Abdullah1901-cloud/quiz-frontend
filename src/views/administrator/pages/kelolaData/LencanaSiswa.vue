<script setup>
import { onMounted, ref } from 'vue';
import { useStudentBadgesStore } from '@/stores/studentBadges';
import { useAuthStore } from '@/stores/auth';
import Skeleton from 'primevue/skeleton';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from "primevue/useconfirm";
import { FilterMatchMode } from '@primevue/core/api';
import { useUiStore } from '@/stores/ui';
dayjs.extend(utc);
dayjs.extend(timezone);
const TIMEZONE = 'Asia/Jakarta';
const uiStore = useUiStore();
const confirm = useConfirm();
const toast = useToast();
const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS }
});
const authStore = useAuthStore();
const studentBadgesStore = useStudentBadgesStore();
const studentBadges = ref(null);
const selectedStudentBadges = ref([]);
const selectedStudent = ref(null);
const detailDialog = ref(null);
onMounted(async () => {
    try {
        await authStore.fetchUser();
        await studentBadgesStore.fetchAllStudentBadges();
        studentBadges.value = studentBadgesStore.studentBadges;
        console.log(studentBadges.value);
    } catch (error) {
        console.log(error);
    }
});

function openDetailStudentBadges(studentBadge){
    selectedStudent.value = studentBadge;
    console.log(selectedStudent.value);
    detailDialog.value = true;
}

function deleteStudentBadges(badgeId) {
    console.log('User ID: ',selectedStudent.value.user_id);
    console.log('Badge ID: ',badgeId.id);
    confirm.require({
        message: 'Apakah Anda yakin ingin menghapus lencana ini dari siswa?',
        header: 'Konfirmasi Hapus Lencana',
        icon: 'pi pi-exclamation-triangle',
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
                await authStore.fetchUser();
                await studentBadgesStore.deleteStudentBadges(selectedStudent.value.user_id, badgeId.id);
                await studentBadgesStore.fetchAllStudentBadges();
                studentBadges.value = studentBadgesStore.studentBadges;
                toast.add({ severity: 'success', summary: 'Success', detail: 'Lencana siswa berhasil dihapus', life: 3000 });
            } catch (error) {
                toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal menghapus lencana siswa', life: 3000 });
                console.log(error);
            }finally{
                detailDialog.value = false;
                selectedStudent.value = null;
            }
        }
    })
}
// function deleteSelected() {
//     confirm.require({
//         message: `Apakah Anda yakin ingin menghapus ${selectedStudentBadges.value.length} lencana siswa yang dipilih?`,
//         header: 'Konfirmasi Hapus Lencana',
//         icon: 'pi pi-exclamation-triangle',
//         rejectProps: {
//             label: 'Batal',
//             severity: 'secondary',
//             outlined: true
//         },
//         acceptProps: {
//             label: 'Hapus',
//             severity: 'danger'
//         },
//         accept: async () => {
//             try {
//                 await authStore.fetchUser();
//                 const deletePromises = selectedStudentBadges.value.map(studentBadge =>
//                     studentBadgesStore.deleteStudentBadges(studentBadge.user_id, studentBadge.badge_id)
//                 );
//                 await Promise.all(deletePromises);
//                 studentBadges.value = studentBadgesStore.studentBadges;
//                 selectedStudentBadges.value = [];
//                 toast.add({ severity: 'success', summary: 'Success', detail: 'Lencana siswa berhasil dihapus', life: 3000 });
//             } catch (error) {
//                 toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal menghapus lencana siswa', life: 3000 });
//                 console.log(error);
//             }
//         }
//     });
// }
</script>

<template>
    <div class="card">
        <!-- Skeleton Loading -->
        <div v-if="uiStore.loading" class="space-y-2">
            <Skeleton width="30%" height="2rem" class="rounded" />
            <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
        </div>
        <DataTable v-else v-model:selection="selectedStudentBadges" :scrollable="true" :value="studentBadges"
            dataKey="user_id"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            :paginator="true" :rows="10" :filters="filters" :rowsPerPageOptions="[5, 10, 25]"
            currentPageReportTemplate="Menampilkan {first} sampai {last} dari {totalRecords} lencana siswa">
            <template #header>
                <div class="flex flex-wrap gap-2 items-center justify-between">
                    <h4 class="m-0">Lencana Siswa</h4>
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
            <Column field="user_id" header="User ID" sortable />
            <Column field="class" header="Kelas" sortable />
            <Column field="total_badges" header="Total Lencana" sortable />
            <Column field="total_points" header="Total Point" sortable />
            <Column header="Aksi">
                <template #body="slotProps">
                    <Button icon="pi pi-eye" severity="info" @click="openDetailStudentBadges(slotProps.data)" />
                </template>
            </Column>
            <template #empty>
                <div class="text-center text-gray-500 p-4">
                    <i class="pi pi-search text-4xl mb-2" />
                    <div>Data tidak ditemukan</div>
                </div>
            </template>
        </DataTable>
        <Dialog v-model:visible="detailDialog" header="Detail Lencana Siswa" :modal="true" :closable="true"
            :style="{ width: '50vw' }">
            <DataTable :value="selectedStudent.badges" dataKey="id">
                <Column field="name" header="Nama Lencana" sortable />
                <Column field="quantity" header="Jumlah" sortable />
                <Column field="point_value" header="Point Lencana" sortable />
                <Column field="earned_at" header="Diberikan Pada" sortable>
                    <template #body="slotProps">
                        {{ dayjs(slotProps.data.earned_at).tz(TIMEZONE).format('DD MMMM YYYY HH:mm') }}
                    </template>
                </Column>
                <Column header="Aksi">
                    <template #body="slotProps">
                        <Button icon="pi pi-trash" severity="danger" @click="deleteStudentBadges(slotProps.data)" />
                    </template>
                </Column>
                <template #empty>
                <div class="text-center text-gray-500 p-4">
                    <i class="pi pi-search text-4xl mb-2" />
                    <div>Data tidak ditemukan</div>
                </div>
            </template>
            </DataTable>
            <template #footer>
                <Button label="Tutup" icon="pi pi-times" severity="secondary" @click="detailDialog = false" />
            </template>
            
        </Dialog>
    </div>
</template>