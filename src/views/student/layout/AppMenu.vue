<script setup>
import { ref, computed } from 'vue';
import {useAuthStore} from '@/stores/auth';
import AppMenuItem from './AppMenuItem.vue';

const authStore = useAuthStore();

const model = computed(() => [
    {
        label: 'Home',
        items: [{ label: 'Dashboard', icon: 'pi pi-fw pi-home', to: '/student/dashboard' }]
    },
    {
        label:'Pages',
        items:[
            {
                label: 'Riwayat Kuis',
                icon: 'pi pi-fw pi-history',
                to: '/student/history-quiz'
            },
            {
                label: 'Leaderboard',
                icon: 'pi pi-fw pi-chart-bar',
                to: '/student/leaderboard'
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
