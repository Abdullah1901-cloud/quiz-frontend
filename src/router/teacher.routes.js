import TeacherLayout from "@/views/teacher/layout/AppLayout.vue";
import TeacherDashboard from "@/views/teacher/pages/Dashboard.vue";
import Result from "@/views/teacher/pages/Result.vue";
import History from "@/views/teacher/pages/History.vue";
import FutureQuiz from "@/views/teacher/pages/FutureQuiz.vue";
import Profile from "@/views/teacher/pages/Profile.vue";
import ChangePassword from "@/views/teacher/pages/ChangePassword.vue";

export default [
  {
    path: "/teacher",
    component: TeacherLayout,
    meta: { requiresAuth: true, role: "teacher" },
    children: [
      {
        path: "dashboard",
        name: "TeacherDashboard",
        component: TeacherDashboard,        
      },
      {
        path: "history",
        name: "History",
        component: History,        
      },
      {
        path: "future-quiz",
        name: "FutureQuiz",
        component: FutureQuiz,        
      },
      {
        path: "results",
        name: "Result",
        component: Result,        
      },
      {
        path: "profile",
        name: "Profile",
        component: Profile,        
      },
      {
        path: "change-password",
        name: " ChangePassword",
        component: ChangePassword,        
      },
    ],
  },
];
