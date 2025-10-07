<script setup>
import { onMounted, computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { studentProfile } from '@/stores/student/studentProfile'
import axios from 'axios'
import dayjs from 'dayjs'
import 'dayjs/locale/id'
import { useToast } from 'primevue/usetoast'

dayjs.locale('id')

const toast = useToast()
const auth = useAuthStore()
const studentProfileStore = studentProfile()

const studentProfileDetails = ref(null)
const loading = ref(false)

const studentDialog = ref(false)
const selectedFile = ref(null)
const currentPhotoUrl = ref(null)
const isEdit = ref(false)
const MAX_FILE_SIZE_MB = 2

onMounted(async () => {
  loading.value = true
  await auth.fetchUser()
  if (auth.user?.role === 'student') {
    try {
      await studentProfileStore.fetchStudentProfile()
      studentProfileDetails.value = studentProfileStore.studentProfileDetails
    } catch (error) {
      console.error('Error fetching user details:', error)
    } finally {
      console.log(studentProfileDetails.value);
      loading.value = false
    }
  }
})
async function deletePhoto(studentId) {
  try {
    loading.value = true;
    await axios.delete(`/students/photo/${studentId}`);
    await studentProfileStore.fetchStudentProfile()
    studentProfileDetails.value = studentProfileStore.studentProfileDetails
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
const user = computed(() => ({
  id: studentProfileStore.studentProfileDetails?.id || '',
  name: studentProfileStore.studentProfileDetails?.name || '',
  class: studentProfileStore.studentProfileDetails?.wali_kelas?.class_name || '',
  foto: studentProfileStore.studentProfileDetails?.photo || '',
  joined: studentProfileStore.studentProfileDetails?.created_at
    ? dayjs(studentProfileStore.studentProfileDetails?.created_at).format('D MMMM YYYY')
    : '',
  user_id: studentProfileStore.studentProfileDetails?.user_id || ''
}))

const getPhotoUrl = (photoPath) => {
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : ''
}

function getInitials(name) {
  if (!name) return '?'
  return name
    .trim()
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getColorFromId(id) {
  const colors = ['#6B7280', '#2563EB', '#16A34A', '#D97706', '#DC2626', '#9333EA']
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

// === Upload foto ===
function openEditPhoto(student) {
  isEdit.value = true
  selectedFile.value = null
  currentPhotoUrl.value = getPhotoUrl(student.foto)
  studentDialog.value = true
}
function onFileChangeAdvanced(event) {
  const file = event.files?.[0]
  if (file) selectedFile.value = file
}
async function uploadPhoto(studentId) {
  if (!selectedFile.value) return
  const formData = new FormData()
  formData.append('photo', selectedFile.value)
  formData.append('role', 'student')

  await axios.patch(`/students/photo/${studentId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Foto diperbarui', life: 3000 })
}
async function savePhoto() {
  try {
    await uploadPhoto(user.value.id)
    await studentProfileStore.fetchStudentProfile()
    studentProfileDetails.value = studentProfileStore.studentProfileDetails
    studentDialog.value = false
  } catch (err) {
    console.error(err)
    toast.add({ severity: 'error', summary: 'Error', detail: 'Gagal upload foto', life: 3000 })
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center py-10">
    <!-- Loading Skeleton -->
    <div v-if="loading" class="space-y-2">
      <Skeleton width="30%" height="2rem" class="rounded" />
      <Skeleton v-for="n in 6" :key="n" width="100%" height="2rem" class="rounded" />
    </div>

    <div v-else class="w-full max-w-3xl space-y-6">
      <!-- === CARD PROFILE === -->
      <div
        class="bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-lg p-6 flex flex-col items-center">
        <div
          class="w-28 h-28 rounded-full shadow-md border-4 border-indigo-300 dark:border-indigo-500 mb-4 overflow-hidden flex items-center justify-center"
          :style="{ backgroundColor: getColorFromId(user.user_id) }">
          <img v-if="user.foto" :src="getPhotoUrl(user.foto)" alt="Foto Siswa" class="w-full h-full object-cover" />
          <span v-else class="text-white font-bold uppercase text-4xl">
            {{ getInitials(user.name) }}
          </span>
        </div>
        <h2 class="text-2xl font-bold text-indigo-700 dark:text-indigo-300 mb-2">
          {{ user.name }}
        </h2>
        <p class="text-gray-500 dark:text-gray-300 mb-2">User ID: {{ user.user_id }}</p>
        <p class="text-gray-500 dark:text-gray-300 mb-2">Kelas: {{ user.class }}</p>
        <p class="text-gray-500 dark:text-gray-300 mb-2">
          Level: {{ studentProfileDetails?.level || '-' }}
        </p>
        <p class="text-gray-500 dark:text-gray-300 mb-2">
          Poin Murni: {{ studentProfileDetails?.pure_point || 0 }}
        </p>
        <p class="text-gray-500 dark:text-gray-300 mb-2">
          Poin dari Badge: {{ studentProfileDetails?.badge_point || 0 }}
        </p>
        <p class="text-gray-500 dark:text-gray-300 mb-2">
          Total Poin: {{ studentProfileDetails?.total_points || 0 }}
        </p>
        <p class="text-gray-500 dark:text-gray-300 mb-2">
          Streak: {{ studentProfileDetails?.streak_count || 0 }}
        </p>
        <p class="text-gray-500 dark:text-gray-300 mb-2">
          Bergabung sejak {{ user.joined }}
        </p>
        <button class="mt-4 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow transition"
          @click="openEditPhoto(user)">
          Ganti Foto Profile
        </button>
      </div>

      <!-- === CARD BADGES === -->
      <div v-if="studentProfileDetails?.badges?.length"
        class="bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-lg p-6">
        <h3 class="text-xl font-semibold mb-4">Badge Siswa</h3>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div v-for="(badge, idx) in studentProfileDetails.badges" :key="idx"
            class="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg flex flex-col items-center">
            <img :src="getPhotoUrl(badge.badgeDetails?.image)" alt="Badge" class="w-20 h-20 object-contain mb-2 rounded-full border-4 border-yellow-400 shadow-lg 
         transition-transform transform hover:scale-110 hover:shadow-yellow-400/70" />

            <p class="font-semibold">{{ badge.badgeDetails?.name }}</p>
            <p class="text-xs text-gray-500 dark:text-gray-300 text-center">
              {{ badge.badgeDetails?.description }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-300 text-center">
              Jumlah: {{ badge.quantity }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-300 text-center">
              Point Badge: {{ badge.badgeDetails?.point_value }} Poin
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-300 text-center">
              Total Points: {{ badge.total_points }} Poin
            </p>
            <p class="text-xs text-gray-400 mt-1">
              Dicapai: {{ dayjs(badge.earned_at).format('D MMM YYYY') }}
            </p>
          </div>
        </div>
      </div>

      <div v-else class="bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-lg p-6 text-center">
        <p class="text-gray-500">Belum ada badge</p>
      </div>
    </div>

    <!-- === DIALOG GANTI FOTO === -->
    <Dialog v-model:visible="studentDialog" header="Ganti Foto Profile" :modal="true" :style="{ width: '450px' }">
      <!-- Preview foto jika sedang edit dan ada foto -->
      <div v-if="user.foto" class="flex items-center gap-3">
        <img :src="getPhotoUrl(user.foto)" class="w-20 h-20 object-cover rounded" />
        <Button label="Hapus Foto" icon="pi pi-trash" severity="danger" @click="deletePhoto(user.id)" :disabled="loading" />
      </div>
      <div class="flex flex-col gap-3">
        <label>Upload Foto</label>
        <FileUpload name="foto" :showUploadButton="false" :showCancelButton="false" @select="onFileChangeAdvanced"
          accept="image/*" :maxFileSize="MAX_FILE_SIZE_MB * 1024 * 1024" chooseLabel="Pilih Foto">
          <template #empty>
            <span>Seret atau pilih file foto</span>
          </template>
        </FileUpload>
      </div>
      <template #footer>
        <Button label="Batal" icon="pi pi-times" text @click="studentDialog = false" />
        <Button label="Simpan" icon="pi pi-check" @click="savePhoto" />
      </template>
    </Dialog>
  </div>
</template>
