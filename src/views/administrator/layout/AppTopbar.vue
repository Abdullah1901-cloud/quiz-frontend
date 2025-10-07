<script setup>
import { ref } from 'vue';
import { useLayout } from '@/layout/composables/layout';
import Logo from '@/assets/images/logoPgri.png';
import { useAuthStore } from '@/stores/auth';
import router from '@/router';
import OverlayPanel from 'primevue/overlaypanel';
import Popover from 'primevue/popover';
import { useToast } from 'primevue/usetoast';
import { useConfirm } from "primevue/useconfirm";

const toast = useToast();
const confirm = useConfirm();
const { toggleMenu, toggleDarkMode, isDarkTheme } = useLayout();
const auth = useAuthStore();

const profilePopover = ref(null);

const items = [
    {
        label: 'Account',
        items: [
            {
                label: 'Profile', 
                icon: 'pi pi-user', 
                command: () => {
                    router.push('/administrator/profile');
                }
            },
            {
                label: 'Change Password', 
                icon: 'pi pi-lock', 
                command: () => {
                    router.push('/administrator/change-password');
                }
            },
            {
                label: 'Logout',
                icon: 'pi pi-sign-out',
                command: async () => {
                    confirm.require({
                        message: 'Anda yakin ingin keluar??',
                        header: 'Logout',
                        icon: 'pi pi-info-circle',
                        rejectLabel: 'Batal',
                        rejectProps: {
                            label: 'Batal',
                            severity: 'secondary',
                            outlined: true
                        },
                        acceptProps: {
                            label: 'Logout',
                            severity: 'danger'
                        },
                        accept: async () => {
                            try {
                                await auth.fetchUser();
                                await auth.logout();
                                router.push('/login');
                                toast.add({ severity: 'success', summary: 'Berhasil', detail: 'Anda telah berhasil keluar', life: 3000 });
                            } catch (err) {
                                console.error(err);
                                toast.add({ severity: 'error', summary: 'Gagal', detail: `Gagal logout |${err}|`, life: 3000 });
                            }
                        },
                        // reject: () => {
                        //     toast.add({ severity: 'error', summary: 'Dibatalkan', detail: 'Anda membatalkan hapus kuis', life: 3000 });
                        // }
                    });

                }
            }
        ]
    }
];

const toggleProfileMenu = (event) => {
    profilePopover.value.toggle(event);
};
</script>


<template>
    <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button class="layout-menu-button layout-topbar-action" @click="toggleMenu">
                <i class="pi pi-bars"></i>
            </button>
            <router-link to="/administrator/dashboard" class="layout-topbar-logo">
                <img :src="Logo" alt="Logo PGRI" class="h-8 w-auto">
                <span>Platform Tugas</span>
            </router-link>
        </div>

        <div class="layout-topbar-actions flex items-center gap-2">
            <button type="button" class="layout-topbar-action" @click="toggleDarkMode">
                <i :class="['pi', { 'pi-moon': isDarkTheme, 'pi-sun': !isDarkTheme }]"></i>
            </button>

            <!-- Tombol trigger -->
            <button type="button" class="layout-topbar-action flex items-center gap-2" @click="toggleProfileMenu">
                <i class="pi pi-user"></i>
                <span>Account</span>
            </button>

            <!-- Popover yang dikontrol manual -->
            <Popover ref="profilePopover">
                <Menu :model="items" class="min-w-[12rem]" />
            </Popover>
        </div>
    </div>
</template>
