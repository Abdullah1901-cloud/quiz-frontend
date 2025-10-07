import StudentLayout from "../views/student/layout/AppLayout.vue";
import StudentQuizLayout from "../views/student/layout/AppQuiz.vue";
import StudentDashboard from "../views/student/pages/Dashboard.vue";
import { quizAttempt } from "../stores/student/quizAttempt";
import Leaderboard from "../views/student/pages/Leaderboard.vue";
import HistoryQuiz from "../views/student/pages/History.vue";
import StudentProfile from "../views/student/pages/Profile.vue";
import ChangePassword from "../views/student/pages/ChangePassword.vue";

export default [
  {
    path: "/student",
    component: StudentLayout,
    meta: { requiresAuth: true, role: "student" },
    children: [
      {
        path: "dashboard",
        name: "StudentDashboard",
        component: StudentDashboard,
      },
      {
        path: "leaderboard",
        name: "StudentLeaderboard",
        component: Leaderboard,
      },
      {
        path: "history-quiz",
        name: "HistoryQuiz",
        component: HistoryQuiz,
      },
      {
        path: "profile",
        name: "StudentProfile",
        component: StudentProfile,
      },
      {
        path: "change-password",
        name: "ChangePassword",
        component: ChangePassword,
      },
    ],
  },
  // router config
{
  path: "/student/quizz/:quizAttemptId",
  name: "student.quiz.attempt",
  props: true,
  beforeEnter: async (to, from, next) => {
    try {
      const quizAttemptStore = quizAttempt();
      await quizAttemptStore.getQuizWithQuestion(to.params.quizAttemptId);
      next();
    } catch (err) {
      console.error(err);
      next('/student/dashboard');
    }
  },
  component: StudentQuizLayout,
  meta: { requiresAuth: true, role: "student" },
},
];
