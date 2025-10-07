import { defineStore } from "pinia";
import axios from "axios";
import {useUiStore} from "./ui";

export const teachersData = defineStore("teachers", {
  state: () => ({
    users: null,
    teachers: null,
    error: null,
  }),

  actions: {
    async fetchUsers() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/users/teacher", {
          withCredentials: true,
        });
        this.users = response.data.users;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data pengguna";
        console.error(err);
      } finally {
        ui.hideLoading();
      }
    },
    async fetchTeachers() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/teacher");
        this.teachers = null;
        this.teachers = response.data.teacher;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data pengguna";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async deleteTeacher(teacherId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/teacher/${teacherId}`, { withCredentials: true });
        this.teachers = null;
        await this.fetchTeachers();
        this.users = null;
        await this.fetchUsers();
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus guru";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async addTeacher(teacher) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post("/teacher", teacher, {
          withCredentials: true,
        });
        this.users = null;
        await this.fetchUsers();
        return response; // ✅ Return response agar bisa diakses oleh component yang memanggilnya
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menambahkan user";
        console.error(err);
        throw err; // agar bisa ditangkap di component
      } finally {
        ui.hideLoading();
      }
    },

    async updateTeacher(teacherId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.patch(`/teacher/${teacherId}`, data);
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update guru";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.users = null;
      this.teachers = null;
      this.error = null;
      setTimeout(() => {
        localStorage.removeItem("teachers");
      }, 50);
    },
  },

  persist: {
    key: "teachers",
    storage: localStorage,
  },
});
