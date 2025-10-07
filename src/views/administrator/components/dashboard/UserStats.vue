<template>
    <div class="col-span-12 lg:col-span-6 xl:col-span-3">
        <div class="card mb-0">
            <div class="flex justify-between mb-4">
                <div>
                    <span class="block text-muted-color font-medium mb-4">Siswa</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">{{ studentCount }}</div>
                </div>
                <div class="flex items-center justify-center bg-blue-100 dark:bg-blue-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-users text-blue-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">{{ recentStudentCount }}+ </span>
            <span class="text-muted-color">dalam 7 hari terakhir</span>
        </div>
    </div>
    <div class="col-span-12 lg:col-span-6 xl:col-span-3">
        <div class="card mb-0">
            <div class="flex justify-between mb-4">
                <div>
                    <span class="block text-muted-color font-medium mb-4">Guru</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">{{ teacherCount }}</div>
                </div>
                <div class="flex items-center justify-center bg-blue-100 dark:bg-blue-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-users text-blue-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">{{ recentTeacherCount }}+ </span>
            <span class="text-muted-color">dalam 7 hari terakhir</span>
        </div>
    </div>
    <div class="col-span-12 lg:col-span-6 xl:col-span-3">
        <div class="card mb-0">
            <div class="flex justify-between mb-4">
                <div>
                    <span class="block text-muted-color font-medium mb-4">Users</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">{{ userCount }}</div>
                </div>
                <div class="flex items-center justify-center bg-blue-100 dark:bg-blue-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-users text-blue-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">{{ recentUserCount }}+ </span>
            <span class="text-muted-color">dalam 7 hari terakhir</span>
        </div>
    </div>
    <div v-if="isSuperAdmin" class="col-span-12 lg:col-span-6 xl:col-span-3">
        <div class="card mb-0">
            <div class="flex justify-between mb-4">
                <div>
                    <span class="block text-muted-color font-medium mb-4">Admins</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">{{ adminCount }}</div>
                </div>
                <div class="flex items-center justify-center bg-blue-100 dark:bg-blue-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-users text-blue-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">{{ recentAdminCount }}+ </span>
            <span class="text-muted-color">dalam 7 hari terakhir</span>
        </div>
    </div>

</template>
<script setup>
import { studentsData } from "@/stores/student";
import { adminsData } from "@/stores/administrator";
import { useAuthStore } from "@/stores/auth";
import { teachersData } from "@/stores/teacher";
import { computed, onMounted, ref } from "vue";
import dayjs from "dayjs";

const isSuperAdmin = computed(() => auth.user?.is_superadmin ?? false);
const students = studentsData();
const admins = adminsData();
const teachers = teachersData();
const auth = useAuthStore();
const studentCount = computed(() => students.students?.length ?? 0);
const teacherCount = computed(() => teachers.teachers?.length ?? 0);
const adminCount = computed(() => admins.admins?.length ?? 0);
const userCount = computed(()=> auth.users?.length ?? 0);
console.log(studentCount);
const recentStudentCount = computed(() => {
  return (students.students ?? []).filter(student => {
    return dayjs(student.created_at).isAfter(dayjs().subtract(7, 'day'));
  }).length;
});
const recentTeacherCount = computed(() => {
  return (teachers.teachers ?? []).filter(teachers => {
    return dayjs(teachers.created_at).isAfter(dayjs().subtract(7, 'day'));
  }).length;
});
const recentUserCount = computed(() => {
  return (auth.users ?? []).filter(users => {
    return dayjs(users.created_at).isAfter(dayjs().subtract(7, 'day'));
  }).length;
});
const recentAdminCount = computed(() => {
  return (admins.admins ?? []).filter(admins => {
    return dayjs(admins.created_at).isAfter(dayjs().subtract(7, 'day'));
  }).length;
});
</script>