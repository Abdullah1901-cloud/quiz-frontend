<script setup>
import { onMounted, computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import { useToast } from 'primevue/usetoast';


dayjs.locale('id');
const toast = useToast();
const auth = useAuthStore();
const loading = ref(false);
const MAX_FILE_SIZE_MB = 2;
onMounted(async () => {
  loading.value = true;
  await auth.fetchUser();
  if (auth.user?.role === "administrator") {
    try {      
      await auth.fetchUserDetails();
    } catch (error) {
      console.error("Error fetching user details:", error);
    } finally {
      loading.value = false;
    }
  }
});

const user = computed(() => ({
  id: auth.userDetails?.id || '',
  name: auth.userDetails?.name || '',
  email: auth.userDetails?.email || '',
  foto: auth.userDetails?.photo || '',
  position: auth.userDetails?.position || '',
  joined: auth.userDetails?.created_at
    ? dayjs(auth.userDetails.created_at).format('D MMMM YYYY')
    : '',
  user_id: auth.userDetails?.user_id || '',
  phone_number: auth.userDetails?.phone_number || '',
  is_active: auth.userDetails?.is_active || 1,
  is_superadmin: auth.userDetails?.is_superadmin || 0,
}));
console.log("User details:", auth.userDetails);

const formAdmin = ref ({
  id: user.value.id,
  name: user.value.name,
  user_id: user.value.user_id,
  position: user.value.position,
  email: user.value.email,
  phone_number: user.value.phone_number,
  foto: user.value.foto,
  is_active: user.value.is_active,
  is_superadmin: user.value.is_superadmin,
});
const adminDialog = ref(false);
const selectedFile = ref(null);
const isEdit = ref(false);
const currentPhotoUrl = ref(null);
const getPhotoUrl = (photoPath) => {
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};

function openEditAdmin(admin) {
  isEdit.value = true;
  selectedFile.value = null;
  formAdmin.value = { ...admin };
  currentPhotoUrl.value = getPhotoUrl(admin.foto);
  adminDialog.value = true;
}
function isValidFileExtension(file) {
  const allowedExtensions = ['jpg', 'jpeg', 'png'];
  const fileExtension = file.name.split('.').pop().toLowerCase();
  return allowedExtensions.includes(fileExtension);
}
async function deletePhoto() {
  try {
    if (!formAdmin.value.id) return;

    loading.value = true;
    await axios.delete(`/administrator/photo/${formAdmin.value.id}`);

    toast.add({
      severity: 'success',
      summary: 'Berhasil',
      detail: 'Foto berhasil dihapus',
      life: 3000
    });
    await auth.fetchUserDetails();
    currentPhotoUrl.value = null; // Reset URL setelah hapus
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
    await auth.fetchUserDetails();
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

    await auth.updateUserDetails(formAdmin.value.user_id, {
      ...formAdmin.value,
      updated_by: auth.user.user_id,
      updated_by_role: auth.user.role
    });

    if (selectedFile.value) {
      await uploadPhoto(formAdmin.value.id || formAdmin.value.user_id);
    }

    toast.add({ severity: 'success', summary: 'Berhasil', detail: isEdit.value ? 'Profile berhasil diubah' : 'Data admin ditambahkan', life: 3000 });
    await auth.fetchUserDetails();
    adminDialog.value = false;

  } catch (err) {
    console.error("Gagal simpan:", err);
    toast.add({ severity: 'error', summary: 'Error', detail: err.response?.data?.message || 'Gagal simpan', life: 3000 });
  } finally {
    loading.value = false;
  }
}
function onFileChangeAdvanced(event) {
  const file = event.files?.[0];
  if (file) {
    console.log("File dipilih:", file);
    selectedFile.value = file;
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
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center py-10">
    <div
      class="bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-lg p-8 w-full max-w-md flex flex-col items-center">
      <div v-if="loading" class="space-y-2">
        <Skeleton width="30%" height="2rem" class="rounded" />
        <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
      </div>
      <div v-else
        class="w-28 h-28 rounded-full shadow-md border-4 border-indigo-300 dark:border-indigo-500 mb-4 overflow-hidden flex items-center justify-center"
        :style="{ backgroundColor: getColorFromId(user.user_id) }">
        <img v-if="user.foto" :src="getPhotoUrl(user.foto)" alt="Foto Siswa" class="w-full h-full object-cover" />
        <span v-else class="text-white font-bold uppercase text-4xl">
          {{ getInitials(user.name) }}
        </span>
      </div>
      <h2 class="text-2xl font-bold text-indigo-700 dark:text-indigo-300 mb-1">{{ user.name }}</h2>
      <p class="text-gray-500 dark:text-gray-300 mb-2">{{ user.user_id }}</p>
      <p class="text-gray-500 dark:text-gray-300 mb-2">{{ user.email }}</p>
      <p class="text-gray-500 dark:text-gray-300 mb-2">{{ user.phone_number }}</p>
      <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">{{ user.position }}</p>
      <div class="flex items-center gap-2 text-gray-400 dark:text-gray-300">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span>Bergabung sejak {{ user.joined }}</span>
      </div>
      <button class="mt-6 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow transition"
        @click="openEditAdmin(user)">
        Ganti Foto Profile
      </button>
    </div>
    <!-- Dialog Tambah/Edit -->
    <Dialog v-model:visible="adminDialog" header="Ganti Foto Profile" :modal="true" :style="{ width: '450px' }">
      <div class="flex flex-col gap-3">
        <label>Foto</label>

        <!-- Preview foto jika sedang edit dan ada foto -->
        <div v-if="isEdit && currentPhotoUrl" class="flex items-center gap-3">
          <img :src="currentPhotoUrl" class="w-20 h-20 object-cover rounded" />
          <Button label="Hapus Foto" icon="pi pi-trash" severity="danger" @click="deletePhoto" :disabled="loading" />
        </div>

        <!-- Upload foto -->
        <FileUpload name="foto" :showUploadButton="false" :showCancelButton="false" @select="onFileChangeAdvanced"
          accept="image/*" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024" chooseLabel="Pilih Foto">
          <template #empty>
            <span>Seret atau pilih file foto</span>
          </template>
        </FileUpload>

      </div>
      <template #footer>
        <Button label="Batal" icon="pi pi-times" text @click="adminDialog = false" />
        <Button label="Simpan" icon="pi pi-check" @click="saveAdmin" :disabled="loading" />
      </template>
    </Dialog>
  </div>
</template>
