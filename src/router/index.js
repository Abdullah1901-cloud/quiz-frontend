import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";
import LandingPage from "../views/landingPage/pages/Landing.vue";
import LoginView from "../views/landingPage/pages/Login.vue";
import adminRoutes from "./admin.routes";
import studentRoutes from "./student.routes";
import teacherRoutes from "./teacher.routes";
import NotFoundPages from "../views/pages/NotFoundPages.vue";

const routes = [
  { path: "/", name: "Home", component: LandingPage },
  { path: "/login", name: "Login", component: LoginView },
  ...adminRoutes,
  ...studentRoutes,
  ...teacherRoutes,
  { path: "/:pathMatch(.*)*", name: "NotFound", component: NotFoundPages },
];
const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore();

  try {
    // ✅ Hanya fetch user jika route butuh login
    if (to.meta.requiresAuth) {
      await auth.fetchUser();

      if (to.meta.role && auth.user.role !== to.meta.role) {
        return next(`/${auth.user.role}/dashboard`);
      }
    }

    // ✅ Kalau sudah login dan ke /login, arahkan ke dashboard
    if (to.path === "/login") {
      try {
        await auth.fetchUser(); // fetch user hanya untuk /login
        if (auth.user) {
          return next(`/${auth.user.role}/dashboard`);
        }
      } catch {
        // Ignore: tetap ke /login kalau fetch gagal
      }
    }

    return next();
  } catch (err) {
    console.warn("Router auth error:", err);

    // ✅ Kalau route butuh login, redirect ke login
    if (to.meta.requiresAuth) {
      return next("/login");
    }

    return next(); // Lanjut jika route tidak butuh login
  }
});


export default router;
