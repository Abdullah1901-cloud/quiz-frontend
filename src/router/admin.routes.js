import AppLayout from "@/views/administrator/layout/AppLayout.vue";
import AdminDashboard from "../views/administrator/pages/Dashboard.vue";
import KelolaSiswa from "../views/administrator/pages/kelolaData/Siswa.vue";
import KelolaUsers from "../views/administrator/pages/kelolaData/Users.vue";
import KelolaAdmin from "../views/administrator/pages/kelolaData/Administrator.vue";
import KelolaGuru from "../views/administrator/pages/kelolaData/Guru.vue";
import KelolaKelas from "../views/administrator/pages/kelolaData/Kelas.vue";
import KelolaMapel from "../views/administrator/pages/kelolaData/Mapel.vue";
import Profile from "../views/administrator/pages/Profile.vue";
import ChangePassword from "../views/administrator/pages/ChangePassword.vue";
import KelolaKuis from "../views/administrator/pages/kelolaData/Kuis.vue";
import LencanaSiswa from "../views/administrator/pages/kelolaData/LencanaSiswa.vue";
import Lencana from "../views/administrator/pages/Lencana.vue";
import Leaderboard from "../views/administrator/pages/Leaderboard.vue";
import StudentProgres from "../views/administrator/pages/StudentProgres.vue";

export default [
  {
    path: "/administrator",
    component: AppLayout,
    meta: { requiresAuth: true, role: "administrator" },
    children: [
      {
        path: "dashboard",
        name: "AdminDashboard",
        component: AdminDashboard,
      },
      {
        path: "kelola-users",
        name: "kelolaUsers",
        component: KelolaUsers,
      },
      {
        path: "kelola-siswa",
        name: "KelolaSiswa",
        component: KelolaSiswa,
      },
      {
        path: "kelola-admin",
        name: "kelolaAdmin",
        component: KelolaAdmin,
      },
      {
        path: "kelola-guru",
        name: "kelolaGuru",
        component: KelolaGuru,
      },
      {
        path: "kelola-kelas",
        name: "kelolaKelas",
        component: KelolaKelas,
      },
      {
        path: "kelola-mapel",
        name: "kelolaMapel",
        component: KelolaMapel,
      },
      {
        path: "kelola-kuis",
        name: "kelolaKuis",
        component: KelolaKuis,
      },
      {
        path: "profile",
        name: "profile",
        component: Profile,
      },
      {
        path: "change-password",
        name: "changePassword",
        component: ChangePassword,
      },
      {
        path: "lencana-siswa",
        name: "lencanaSiswa",
        component: LencanaSiswa,
      },
      {
        path: "kelola-lencana",
        name: "kelolaLencana",
        component: Lencana,
      },
      {
        path: "leaderboard",
        name: "leaderboard",
        component: Leaderboard,
      },
      {
        path: "progres-student",
        name: "progresStudent",
        component: StudentProgres,
      },
    ],
  },
];
