<script setup>
import { ref, computed } from 'vue';
import {useAuthStore} from '@/stores/auth';
import AppMenuItem from './AppMenuItem.vue';

const authStore = useAuthStore();

const model = computed(() => [
    {
        label: 'Home',
        items: [{ label: 'Dashboard', icon: 'pi pi-fw pi-home', to: '/teacher/dashboard' }]
    },{
        label:'Pages',
        items:[
            {
                label: 'Kuis Mendatang',
                icon: 'pi pi-calendar-plus',
                to: '/teacher/future-quiz'
            },
            {
                label: 'Riwayat Kuis',
                icon: 'pi pi-history',
                to: '/teacher/history'
            },
            {
                label: 'Hasil',
                icon: 'pi pi-chart-bar',
                to: '/teacher/results'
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
