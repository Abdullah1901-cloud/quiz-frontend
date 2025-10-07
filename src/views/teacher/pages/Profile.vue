<script setup>
import { onMounted, computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { quizzesData } from '@/stores/quizzes';
import axios from 'axios'
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import { useToast } from 'primevue/usetoast';


dayjs.locale('id');
const toast = useToast();
const auth = useAuthStore();
const quizzes = quizzesData();
// const userDetails = ref(null);
const totalQuizzes = ref(0);
const loading = ref(false);
const MAX_FILE_SIZE_MB = 2;
onMounted(async () => {
  loading.value = true;
  await auth.fetchUser();
  if (auth.user?.role === "teacher") {
    try {
      await auth.fetchUserDetails();
      // userDetails.value = auth.userDetails;
      await quizzes.fetchQuizzes(auth.userDetails?.user_id);
      totalQuizzes.value = quizzes.quizzes.length||0;
    } catch (error) {
      console.error("Error fetching user details:", error);
    } finally {
      console.log("User details:", auth.userDetails);
      console.log("Total quizzes:", quizzes.quizzes);
      loading.value = false;
    }
  }
});

const user = computed(() => ({
  id: auth.userDetails?.id || '',
  name: auth.userDetails?.name || '',
  foto: auth.userDetails?.photo || '',
  joined: auth.userDetails?.created_at
    ? dayjs(auth.userDetails?.created_at).format('D MMMM YYYY')
    : '',
  user_id: auth.userDetails?.user_id || '',
  is_active: auth.userDetails?.is_active || 1,
}));
// console.log("User details:", userDetails.value);

const formTeacher = ref ({
  id: user.value.id,
  name: user.value.name,
  user_id: user.value.user_id,
  foto: user.value.foto,
  is_active: user.value.is_active,
});
const teacherDialog = ref(false);
const selectedFile = ref(null);
const isEdit = ref(false);
const currentPhotoUrl = ref(null);
const getPhotoUrl = (photoPath) => {
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : '';
};

function openEditTeacher(teacher) {
  isEdit.value = true;
  selectedFile.value = null;
  formTeacher.value = { ...teacher };
  currentPhotoUrl.value = getPhotoUrl(teacher.foto);
  teacherDialog.value = true;
}
function isValidFileExtension(file) {
  const allowedExtensions = ['jpg', 'jpeg', 'png'];
  const fileExtension = file.name.split('.').pop().toLowerCase();
  return allowedExtensions.includes(fileExtension);
}
async function deletePhoto() {
  try {
    if (!formTeacher.value.id) return;

    loading.value = true;
    await axios.delete(`/teacher/photo/${formTeacher.value.id}`);

    toast.add({
      severity: 'success',
      summary: 'Berhasil',
      detail: 'Foto berhasil dihapus',
      life: 3000
    });
    await auth.fetchUserDetails();    
    currentPhotoUrl.value = null; // Reset URL setelah hapus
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
  formData.append("photo", selectedFile.value);
  formData.append('role', 'teacher');

  try {
    const response = await axios.patch(`/teacher/photo/${teacherId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    console.log("Upload berhasil:", response.data);
  } catch (err) {
    console.error("Upload foto gagal:", err);
    throw err; // biar catch di saveStudent bisa mendeteksi
  }
}
async function saveTeacher() {
  loading.value = true;
  await auth.fetchUser();
  await auth.fetchUserDetails();
  try {
    if (!formTeacher.value.name || !formTeacher.value.user_id ) {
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

    await auth.updateUserDetails(formTeacher.value.user_id, {
      ...formTeacher.value,
    });

    if (selectedFile.value) {
      await uploadPhoto(formTeacher.value.id || formTeacher.value.user_id);
    }

    toast.add({ severity: 'success', summary: 'Berhasil', detail: isEdit.value ? 'Profile berhasil diubah' : 'Data admin ditambahkan', life: 3000 });
    await auth.fetchUserDetails();
    teacherDialog.value = false;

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
    <div v-if="loading" class="space-y-2">
        <Skeleton width="30%" height="2rem" class="rounded" />
        <Skeleton v-for="n in 10" :key="n" width="100%" height="2rem" class="rounded" />
      </div>
    <div v-else
      class="bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-lg p-8 w-full max-w-md flex flex-col items-center">
      <div 
        class="w-28 h-28 rounded-full shadow-md border-4 border-indigo-300 dark:border-indigo-500 mb-4 overflow-hidden flex items-center justify-center"
        :style="{ backgroundColor: getColorFromId(user.user_id) }">
        <img v-if="user.foto" :src="getPhotoUrl(user.foto)" alt="Foto Siswa" class="w-full h-full object-cover" />
        <span v-else class="text-white font-bold uppercase text-4xl">
          {{ getInitials(user.name) }}
        </span>
      </div>
      <h2 class="text-2xl font-bold text-indigo-700 dark:text-indigo-300 mb-1">{{ user.name }}</h2>
      <p class="text-gray-500 dark:text-gray-300 mb-2">Total Kuis Dibuat: {{ totalQuizzes }}</p>
      <p class="text-gray-500 dark:text-gray-300 mb-2">User ID: {{ user.user_id }}</p>
      <div class="flex items-center gap-2 text-gray-400 dark:text-gray-300">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span>Bergabung sejak {{ user.joined }}</span>
      </div>
      <button class="mt-6 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow transition"
        @click="openEditTeacher(user)">
        Ganti Foto Profile
      </button>
    </div>
    <!-- Dialog Tambah/Edit -->
    <Dialog v-model:visible="teacherDialog" header="Ganti Foto Profile" :modal="true" :style="{ width: '450px' }">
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
        <Button label="Batal" icon="pi pi-times" text @click="teacherDialog = false" />
        <Button label="Simpan" icon="pi pi-check" @click="saveTeacher" :disabled="loading" />
      </template>
    </Dialog>
  </div>
</template>
