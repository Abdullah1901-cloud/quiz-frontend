import { defineStore } from "pinia";
import axios from "axios";
import { adminsData } from "./administrator";
import { studentsData } from "./student";
import { teachersData } from "./teacher";
import { classData } from "./classes";
import { coursesData } from "./courses";
import { quizzesData } from "./quizzes";
import { quizAttempt } from "./student/quizAttempt";
import {useUiStore} from "./ui";


export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null,
    users: null,
    userDetails: null,
    error: null,
    message: null,
  }),

  actions: {
    async login(user_id, password) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post(
          "/login",
          { user_id, password },
          { withCredentials: true, timeout: 5000 },
        );
        this.user = response.data.user;
        this.message = response.data.message;
      } catch (err) {
        if (err.code === "ECONNABORTED") {
          this.error = "Tidak dapat menghubungi server. Coba lagi nanti.";
        } else {
          this.error = err.response?.data?.message || "Login gagal";
        }
        this.user = null;
        throw err;
        console.error(err);
      } finally {
        ui.hideLoading();
      }
    },
    async fetchUsers() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/users", { withCredentials: true });
        this.users = response.data.users;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data pengguna";
        console.error(err);
      } finally {
        ui.hideLoading();
      }
    },
    async fetchUser() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/me", { withCredentials: true });
        this.user = response.data.user || response.data; // tergantung format respons /me
      } catch (err) {
        if (err.response?.status === 401) {
          this.error = err.response?.data?.message;
          console.warn(err.response?.data?.message);
          this.$reset();
        } else if (err.response?.status === 403) {
          this.error = err.response?.data?.message;
          this.$reset();
        } else {
          this.error =
            err.response?.data?.message || "Gagal mengambil data pengguna";
          console.error(err);
          this.$reset();
        }
        throw err;
      } finally {
        ui.hideLoading();
      }
    },

    async fetchUserDetails() {
      if (!this.user) return;
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(
          `/${this.user.role}/${this.user.user_id}`,
          {
            withCredentials: true,
          },
        );
        const role = this.user.role;
        this.userDetails = response.data[role] || response.data;
        console.log("User details fetched:", this.userDetails);
      } catch (err) {
        this.userDetails = null;
        this.error =
          err.response?.data?.message || "Gagal mengambil detail pengguna";
        console.error(err);
      } finally {
        ui.hideLoading();
      }
    },
    async updateUserDetails(userId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.patch(`/${this.user.role}/${userId}`, data,
          {
            withCredentials: true,
          });
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update user";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    async logout() {
      const ui = useUiStore();
      ui.showLoading();
      try {
        await axios.delete("/logout", { withCredentials: true });
      } catch (err) {
        this.error = err.response?.data?.message || "Logout gagal";
        console.error(err);
      } finally {
        const adminStore = adminsData();
        const studentStore = studentsData();
        const teacherStore = teachersData();
        const classesStore = classData();
        const coursesStore = coursesData();
        const quizzesStore = quizzesData();
        const quizAttemptStore = quizAttempt();
        // Reset semua store terkait

        adminStore.$reset();
        studentStore.$reset();
        teacherStore.$reset();
        classesStore.$reset();
        coursesStore.$reset();
        quizzesStore.$reset();
        quizAttemptStore.$reset();
        this.$reset();
        ui.hideLoading();
      }
    },
    async deleteUser(userId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/users/${userId}`, { withCredentials: true });
        // Hapus dari state users (jika ada)
        if (this.users) {
          this.users = this.users.filter((u) => u.user_id !== userId);
        }
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus user";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async addUser(user) {
      const ui = useUiStore();      
      ui.showLoading();
      this.error = null;
      try {
        await axios.post("/users", user, { withCredentials: true });
        await this.fetchUsers(); // refresh data users agar sinkron
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menambahkan user";
        console.error(err);
        throw err; // agar bisa ditangkap di component
      } finally {
        ui.hideLoading();
      }
    },
    async updateUser(uuid, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.patch(`/users/${uuid}`, data);
        await this.fetchUsers(); // Refresh data setelah update
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update user";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.user = null;
      this.users = null;
      this.userDetails = null;
      this.error = null;
      // setTimeout(() => {
      //   localStorage.removeItem("auth");
      // }, 50); // bisa disesuaikan (20–100ms)
    },
  },
});
