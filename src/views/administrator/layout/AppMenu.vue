<script setup>
import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import AppMenuItem from './AppMenuItem.vue';

const authStore = useAuthStore();

const model = computed(() => [
    {
        label: 'Beranda',
        items: [{ label: 'Beranda', icon: 'pi pi-fw pi-home', to: '/administrator/dashboard' }]
    },
    {
        label: 'Halaman',
        items: [
            {
                label: 'Kelola Data',
                icon: 'pi pi-database',
                items: [
                    {
                        label: 'Akun',
                        icon: 'pi pi-user-edit',
                        to: '/administrator/kelola-users'
                    },
                    {
                        label: 'Siswa',
                        icon: 'pi pi-graduation-cap',
                        to: '/administrator/kelola-siswa'
                    },
                    ...(authStore.user?.is_superadmin
                        ? [{
                            label: 'Admin',
                            icon: 'pi pi-shield',
                            to: '/administrator/kelola-admin'
                        }]
                        : []),
                    {
                        label: 'Guru',
                        icon: 'pi pi-user',
                        to: '/administrator/kelola-guru'
                    },
                    {
                        label: 'Kelas',
                        icon: 'pi pi-users',
                        to: '/administrator/kelola-kelas'
                    },
                    {
                        label: 'Mata Pelajaran',
                        icon: 'pi pi-book',
                        to: '/administrator/kelola-mapel'
                    },
                    {
                        label: 'Kuis',
                        icon: 'pi pi-question',
                        to: '/administrator/kelola-kuis'
                    },
                    {
                        label: 'Lencana Siswa',
                        icon: 'pi pi-sparkles',
                        to: '/administrator/lencana-siswa'
                    }
                ]
            },
            {
                label: 'Lencana',
                icon: 'pi pi-star',
                to: '/administrator/kelola-lencana'
            },
            {
                label: 'Leaderboard',
                icon: 'pi pi-trophy',
                to: '/administrator/leaderboard'
            },
            {
                label: 'Perkembangan Siswa',
                icon: 'pi pi-chart-line',
                to: '/administrator/progres-student'
            },
        ]
    },
]);
</script>

<template>
    <ul class="layout-menu">
        <template v-for="(item, i) in model" :key="item">
            <app-menu-item v-if="!item.separator" :item="item" :index="i"></app-menu-item>
            <li v-if="item.separator" class="menu-separator"></li>
        </template>
    </ul>
</template>

<style lang="scss" scoped></style>
