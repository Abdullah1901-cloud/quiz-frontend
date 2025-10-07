<script setup>
import QuizDetails from '@/views/administrator/components/dashboard/QuizDetails.vue';
import UserStats from '@/views/administrator/components/dashboard/UserStats.vue';
import { useAuthStore } from "@/stores/auth";
import { studentsData } from "@/stores/student";
import { teachersData } from '@/stores/teacher';
import { adminsData } from '@/stores/administrator';
import { quizzesData } from '@/stores/quizzes';
import { onMounted } from "vue";
import { classData } from '@/stores/classes';
import { coursesData } from '@/stores/courses';

const courseStore = coursesData();
const classStore = classData();

const student = studentsData();
const auth = useAuthStore();
const teacher = teachersData();
const admin = adminsData();
const quizzes = quizzesData();
onMounted(async () => {
  await auth.fetchUser();
  try {
    await auth.fetchUsers();
    await student.fetchStudents();
    await teacher.fetchTeachers();
    if (auth.user?.is_superadmin) {
      await admin.fetchAdmins();
    }
    await quizzes.fetchAllQuizzes();
    if (!classStore.classes) await classStore.fetchClasses();
    if (!courseStore.courses) await courseStore.fetchCourses();
  } catch (error) {
    if (auth.error) {
      console.log("Error auth: ", auth.error); // Debug cek isi auth.error
    } else if (student.error) {
      console.log(student.error); // Debug cek isi student.error
    }
  }
});
</script>

<template>
  <div class="flex flex-col gap-8">
    <div class="grid grid-cols-12 gap-8">
      <UserStats />
    </div>
    <div class="col-span-12 xl:col-span-6 w-full">
      <QuizDetails />
    </div>
  </div>
</template>
