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
                    <span class="block text-muted-color font-medium mb-4">Users</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">7</div>
                </div>
                <div class="flex items-center justify-center bg-cyan-100 dark:bg-cyan-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-users text-cyan-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">5 </span>
            <span class="text-muted-color">baru didaftarkan</span>
        </div>
    </div>
    <div class="col-span-12 lg:col-span-6 xl:col-span-3">
        <div class="card mb-0">
            <div class="flex justify-between mb-4">
                <div>
                    <span class="block text-muted-color font-medium mb-4">Guru</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">2</div>
                </div>
                <div class="flex items-center justify-center bg-cyan-100 dark:bg-cyan-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-users text-cyan-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">2 </span>
            <span class="text-muted-color">baru ditambahkan</span>
        </div>
    </div>
    <div class="col-span-12 lg:col-span-6 xl:col-span-3">
        <div class="card mb-0">
            <div class="flex justify-between mb-4">
                <div>
                    <span class="block text-muted-color font-medium mb-4">Admin</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">2</div>
                </div>
                <div class="flex items-center justify-center bg-cyan-100 dark:bg-cyan-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-users text-cyan-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">2 </span>
            <span class="text-muted-color">baru ditambahkan</span>
        </div>
    </div>
    <div class="col-span-12 lg:col-span-6 xl:col-span-3">
        <div class="card mb-0">
            <div class="flex justify-between mb-4">
                <div>
                    <span class="block text-muted-color font-medium mb-4">Report</span>
                    <div class="text-surface-900 dark:text-surface-0 font-medium text-xl">10 Unread</div>
                </div>
                <div class="flex items-center justify-center bg-purple-100 dark:bg-purple-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                    <i class="pi pi-comment text-purple-500 !text-xl"></i>
                </div>
            </div>
            <span class="text-primary font-medium">15 </span>
            <span class="text-muted-color">responded</span>
        </div>
    </div>
</template>
<script setup>
import { studentsData } from "@/stores/student";
import { computed, onMounted, ref } from "vue";
import dayjs from "dayjs";

const students = studentsData();
const studentCount = computed(() => students.students?.length ?? 0);
console.log(studentCount);
const recentStudentCount = computed(() => {
  return (students.students ?? []).filter(student => {
    return dayjs(student.created_at).isAfter(dayjs().subtract(7, 'day'));
  }).length;
});
</script>