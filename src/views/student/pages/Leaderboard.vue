<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4">
    <div class="max-w-4xl mx-auto">
      <div class="flex md:flex-row flex-col justify-center gap-4 mb-6">
        <!-- Filter Waktu -->
        <select v-model="timeFilter" @change="fetchLeaderboard"
          class="border rounded-lg px-3 py-2 dark:bg-gray-800 dark:text-white">
          <option value="">Semua Waktu</option>
          <option value="weekly">Mingguan (Senin-Sabtu)</option>
          <option value="monthly">Bulanan</option>
        </select>

        <!-- Filter Tingkat Kelas -->
        <select v-model="gradeFilter" @change="fetchLeaderboard"
          class="border rounded-lg px-3 py-2 dark:bg-gray-800 dark:text-white">
          <option value="">Semua Tingkat</option>
          <option value="7">Kelas 7</option>
          <option value="8">Kelas 8</option>
          <option value="9">Kelas 9</option>
        </select>

        <!-- Filter Kelas -->
        <select v-model="classFilter" @change="fetchLeaderboard"
          class="border rounded-lg px-3 py-2 dark:bg-gray-800 dark:text-white">
          <option value="">Semua Kelas</option>
          <option v-for="kelas in classStore.classes" :key="kelas.id" :value="kelas.class_name">
            {{ kelas.class_name }}
          </option>
        </select>

      </div>

      <!-- Header -->
      <div class="text-center mb-12">
        <h1 class="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
          <i class="fas fa-trophy mr-3 text-yellow-400"></i>
          LEADERBOARD
        </h1>
      </div>

      <!-- Podium Section -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <!-- Rank #2 -->
        <div v-if="top3[1]" class="podium-item order-2 md:order-1">
          <div class="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 text-center h-full transform -translate-y-4"
            :class="top3[1].user_id === auth.user?.user_id ? 'ring-4 ring-green-500' : ''"
            @click="openStudentDetails(top3[1].user_id)">
            <div class="mb-4">
              <div
                class="rank-badge bg-gray-300 text-gray-800 dark:bg-gray-600 dark:text-gray-100 mx-auto mb-3 text-lg">
                2
              </div>
              <div class="w-20 h-20 mx-auto mb-4 rounded-full border-4 border-gray-300 overflow-hidden flex items-center justify-center
                       bg-gray-200 dark:bg-gray-700"
                :style="{ backgroundColor: getColorFromId(top3[1].user_id || '') }">
                <template v-if="top3[1].photo">
                  <img :src="getPhotoUrl(top3[1].photo)" class="w-full h-full object-cover" />
                </template>
                <template v-else>
                  <i class="pi pi-user text-gray-600 dark:text-gray-300 text-2xl" />
                </template>
              </div>
            </div>
            <h3 class="font-semibold text-gray-800 dark:text-gray-100 text-xl mb-2">{{ top3[1].name }}</h3>
            <p class="text-gray-600 dark:text-gray-300 text-sm mb-4">@{{ top3[1].user_id }}</p>
            <div
              class="bg-blue-100 dark:bg-blue-900 dark:text-blue-100 text-blue-800 px-4 py-2 rounded-full font-semibold inline-block">
              <i class="fas fa-star mr-2"></i>
              {{ formatPoints(top3[1].total_points) }} Points
            </div>
          </div>
        </div>

        <!-- Rank #1 -->
        <div v-if="top3[0]" class="podium-item order-1 md:order-2">
          <div
            class="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl shadow-2xl p-6 text-center h-full transform -translate-y-8"
            :class="top3[0].user_id === auth.user?.user_id ? 'ring-4 ring-green-500' : ''"
            @click="openStudentDetails(top3[0].user_id)">
            <div class="mb-4">
              <div class="crown-animation text-2xl text-white mb-2">
                <i class="fas fa-crown"></i>
              </div>
              <div class="rank-badge bg-white text-yellow-600 mx-auto mb-3 text-lg">1</div>
              <div class="w-24 h-24 mx-auto mb-4 rounded-full border-4 border-white overflow-hidden flex items-center justify-center
                       bg-white/20">
                <template v-if="top3[0].photo">
                  <img :src="getPhotoUrl(top3[0].photo)" class="w-full h-full object-cover" />
                </template>
                <template v-else>
                  <i class="pi pi-user text-white text-3xl" />
                </template>
              </div>
            </div>
            <h3 class="font-semibold text-white text-2xl mb-2">{{ top3[0].name }}</h3>
            <p class="text-yellow-100 mb-4">@{{ top3[0].user_id }}</p>
            <div class="bg-white text-orange-600 px-4 py-2 rounded-full font-semibold inline-block">
              <i class="fas fa-trophy mr-2"></i>
              {{ formatPoints(top3[0].total_points) }} Points
            </div>
          </div>
        </div>

        <!-- Rank #3 -->
        <div v-if="top3[2]" class="podium-item order-3 md:order-3">
          <div class="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 text-center h-full transform -translate-y-2"
            :class="top3[2].user_id === auth.user?.user_id ? 'ring-4 ring-green-500' : ''"
            @click="openStudentDetails(top3[2].user_id)">
            <div class="mb-4">
              <div class="rank-badge bg-amber-700 text-white mx-auto mb-3 text-lg">3</div>
              <div class="w-20 h-20 mx-auto mb-4 rounded-full border-4 border-amber-600 overflow-hidden flex items-center justify-center
                       bg-gray-200 dark:bg-gray-700"
                :style="{ backgroundColor: getColorFromId(top3[2].user_id || '') }">
                <template v-if="top3[2].photo">
                  <img :src="getPhotoUrl(top3[2].photo)" class="w-full h-full object-cover" />
                </template>
                <template v-else>
                  <i class="pi pi-user text-gray-600 dark:text-gray-300 text-2xl" />
                </template>
              </div>
            </div>
            <h3 class="font-semibold text-gray-800 dark:text-gray-100 text-xl mb-2">{{ top3[2].name }}</h3>
            <p class="text-gray-600 dark:text-gray-300 text-sm mb-4">@{{ top3[2].user_id }}</p>
            <div
              class="bg-amber-100 dark:bg-amber-900 dark:text-amber-100 text-amber-800 px-4 py-2 rounded-full font-semibold inline-block">
              <i class="fas fa-medal mr-2"></i>
              {{ formatPoints(top3[2].total_points) }} Points
            </div>
          </div>
        </div>
      </div>

      <!-- List Section (Ranks 4-50) -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden">
        <div class="bg-gray-50 dark:bg-gray-700 px-6 py-4 border-b dark:border-gray-600">
          <h2 class="text-xl font-semibold text-gray-800 dark:text-gray-100">
            <i class="fas fa-list-ol mr-3 text-purple-600"></i>
            Peringkat 4–{{ maxDisplay }}
          </h2>
        </div>

        <div class="divide-y divide-gray-100 dark:divide-gray-700">
          <div v-for="(user, idx) in leaderboardUsers" :key="user.user_id" @click="openStudentDetails(user.user_id)"
            class="p-4 sm:p-5 flex items-center justify-between transition-colors cursor-pointer" :class="[
              'hover:bg-gray-50 dark:hover:bg-gray-700/60',
              user.user_id === auth.user?.user_id ? 'bg-green-50 dark:bg-green-900/40 ring-2 ring-green-400' : ''
            ]">
            <div class="flex items-center gap-4 min-w-0">
              <!-- Rank badge (lebih rapih) -->
              <div class="flex-none w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-200 dark:bg-gray-600
                       text-gray-700 dark:text-gray-100 font-semibold grid place-items-center">
                {{ idx + 4 }}
              </div>

              <!-- Avatar -->
              <div class="flex-none w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border border-gray-300 dark:border-gray-600
                       flex items-center justify-center bg-gray-200 dark:bg-gray-700">
                <template v-if="user.photo">
                  <img :src="getPhotoUrl(user.photo)" class="w-full h-full object-cover" />
                </template>
                <template v-else>
                  <i class="pi pi-user text-gray-500 dark:text-gray-300 text-base sm:text-lg" />
                </template>
              </div>

              <!-- Nama + id -->
              <div class="min-w-0">
                <!-- Nama dibuat lebih kecil -->
                <h4 class="text-sm sm:text-[15px] font-semibold text-gray-800 dark:text-gray-100 truncate">
                  {{ user.name }}
                </h4>
                <p class="text-xs text-gray-500 dark:text-gray-400 truncate">@{{ user.user_id }}</p>
              </div>
            </div>

            <!-- Points -->
            <div class="text-right">
              <div class="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-100">
                {{ formatPoints(user.total_points) }}
              </div>
              <div class="text-xs text-gray-500 dark:text-gray-400">Points</div>
            </div>
          </div>

          <!-- Logged in user jika tidak masuk top 50 -->
          <div v-if="loggedInUser && !isInTop50"
            class="p-4 sm:p-5 flex items-center justify-between bg-yellow-50 dark:bg-yellow-900/30 cursor-pointer"
            @click="openStudentDetails(loggedInUser.user_id)">
            <div class="flex items-center gap-4 min-w-0">
              <div
                class="flex-none w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-yellow-200 dark:bg-yellow-700 text-gray-800 dark:text-gray-100 font-semibold grid place-items-center">
                {{ loggedInUserRank }}
              </div>
              <div class="flex-none w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border border-gray-300 dark:border-gray-600
                       flex items-center justify-center bg-gray-200 dark:bg-gray-700">
                <i class="pi pi-user text-gray-600 dark:text-gray-300 text-base sm:text-lg" />
              </div>
              <div class="min-w-0">
                <h4 class="text-sm sm:text-[15px] font-semibold text-gray-800 dark:text-gray-100 truncate">
                  {{ loggedInUser.name }}
                </h4>
                <p class="text-xs text-gray-500 dark:text-gray-400 truncate">@{{ loggedInUser.user_id }}</p>
              </div>
            </div>
            <div class="text-right">
              <div class="text-base sm:text-lg font-semibold text-gray-800 dark:text-gray-100">
                {{ formatPoints(loggedInUser.total_points) }}
              </div>
              <div class="text-xs text-gray-500 dark:text-gray-400">Points</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- STUDENT DETAIL DIALOG -->
    <Dialog v-model:visible="showDetailDialog" modal :style="{ width: '450px' }" class="mx-2">
      <div v-if="selectedStudent" class="space-y-4">
        <!-- Foto dan Nama -->
        <div class="flex flex-col items-center">
          <div class="w-24 h-24 mx-auto mb-4 rounded-full border-4 border-amber-600 overflow-hidden flex items-center justify-center
                       bg-gray-200 dark:bg-gray-700">
            <template v-if="selectedStudent.photo">
              <img :src="getPhotoUrl(selectedStudent.photo)" class="w-full h-full object-cover" />
            </template>
            <template v-else>
              <i class="pi pi-user text-gray-600 dark:text-gray-300 text-2xl" />
            </template>
          </div>
          <h2 class="mt-3 text-xl font-semibold">{{ selectedStudent.name }}</h2>
          <p class="text-gray-500">Level {{ selectedStudent.level }} | Streak: {{ selectedStudent.streak_count }}</p>
          <p class="text-gray-500">Kelas: {{ selectedStudent.wali_kelas?.class_name || '-' }}</p>
        </div>

        <!-- Poin -->
        <div class="grid grid-cols-2 gap-4 text-center">
          <!-- Kotak Total Poin (full width) -->
          <div class="bg-gray-100 dark:bg-gray-700 rounded-lg p-3 col-span-2">
            <p class="text-sm text-gray-500 dark:text-gray-300">Total Poin</p>
            <p class="text-lg font-bold">{{ selectedStudent.total_points }}</p>
          </div>

          <!-- Kotak Poin Murni -->
          <div class="bg-gray-100 dark:bg-gray-700 rounded-lg p-3">
            <p class="text-sm text-gray-500 dark:text-gray-300">Poin Murni</p>
            <p class="text-lg font-bold">{{ selectedStudent.pure_point }}</p>
          </div>

          <!-- Kotak Poin Badge -->
          <div class="bg-gray-100 dark:bg-gray-700 rounded-lg p-3">
            <p class="text-sm text-gray-500 dark:text-gray-300">Poin Badge</p>
            <p class="text-lg font-bold">{{ selectedStudent.badge_point }}</p>
          </div>
        </div>


        <!-- Badges -->
        <div>
          <h3 class="text-lg font-semibold mb-2">Badges</h3>
          <div v-if="selectedStudent.badges?.length" class="grid grid-cols-3 gap-3">
            <div v-for="badge in selectedStudent.badges" :key="badge.id"
              class="flex flex-col items-center bg-gray-100 dark:bg-gray-700 p-2 rounded-lg">
              <img :src="getPhotoUrl(badge.badgeDetails.image)" alt="badge" class="w-20 h-20 object-contain mb-2 rounded-full border-4 border-yellow-400 shadow-lg 
         transition-transform transform hover:scale-110 hover:shadow-yellow-400/70" />
              <p class="text-xs text-center mt-1">{{ badge.badgeDetails.name }}</p>
              <p class="text-xs text-gray-500">{{ badge.badgeDetails.point_value }} Poin</p>
              <p class="text-xs text-gray-500">x{{ badge.quantity }}</p>
            </div>
          </div>
          <p v-else class="text-gray-500">Belum ada badge</p>
        </div>
      </div>
      <div v-else class="text-center p-6">
        <p>Loading...</p>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { leaderboard } from '@/stores/leaderboard'
import axios from 'axios'
import { classData } from '@/stores/classes';

const classStore = classData();

const timeFilter = ref('')
const gradeFilter = ref('')
const classFilter = ref('')
const auth = useAuthStore()
const student = leaderboard()
const showDetailDialog = ref(false);
const selectedStudent = ref(null);
const getPhotoUrl = (photoPath) => {
  return photoPath ? `${axios.defaults.baseURL}/${photoPath}` : ''
}
const maxDisplay = 50

// Fallback array kosong
const allStudents = computed(() => student.students || [])

// Top 3 (1..3)
const top3 = computed(() => allStudents.value.slice(0, 3))

// Ranking list 4..maxDisplay
const leaderboardUsers = computed(() => allStudents.value.slice(3, maxDisplay))

// User login
const loggedInUser = computed(() => {
  return allStudents.value.find(u => u.user_id === auth.user?.user_id) || null
})

// Rank user login
const loggedInUserRank = computed(() => {
  if (!loggedInUser.value) return null
  return allStudents.value.findIndex(u => u.user_id === loggedInUser.value.user_id) + 1
})

// Cek apakah user login masuk top 50
const isInTop50 = computed(() => {
  return loggedInUserRank.value !== null && loggedInUserRank.value <= maxDisplay
})
const fetchLeaderboard = () => {
  student.fetchStudents({
    timeFilter: timeFilter.value,
    gradeFilter: gradeFilter.value,
    classFilter: classFilter.value
  })
}
onMounted(async () => {
  try {
    fetchLeaderboard()
    if (!classStore.classes) await classStore.fetchClasses();
  } catch (error) {
    console.error('Error fetching leaderboard data:', error)
  }
});

function formatPoints(p) {
  if (p == null) return '0'
  // Format ribuan 1.234 dll
  return new Intl.NumberFormat('id-ID').format(p)
}

// Warna konsisten berdasarkan user_id
function getColorFromId(id) {
  if (!id) return '#6B7280'
  const colors = ['#6B7280', '#2563EB', '#16A34A', '#D97706', '#DC2626', '#9333EA']
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}
// Fetch detail student
const openStudentDetails = async (userId) => {
  showDetailDialog.value = true;
  selectedStudent.value = null;
  try {
    const res = await axios.get(`/student/details/${userId}`);
    selectedStudent.value = res.data.student;
  } catch (err) {
    console.error(err);
  }
};
</script>

<style scoped>
.podium-item:hover {
  transform: translateY(-5px);
}

.rank-badge {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-weight: 600;
}

.crown-animation {
  animation: crownBounce 2s infinite;
}

@keyframes crownBounce {

  0%,
  100% {
    transform: translateY(0)
  }

  50% {
    transform: translateY(-5px)
  }
}
</style>
