import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "./ui";


export const studentsData = defineStore("students", {
  state: () => ({
    users: null,
    students: null,
    classes: null,
    error: null,
  }),

  actions: {
    async fetchUsers() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/users/student", {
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
    async fetchClasses() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/student/class", {
          withCredentials: true,
        });
        this.classes = response.data.classes;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data pengguna";
        console.error(err);
      } finally {
        ui.hideLoading();
      }
    },
    async fetchStudents() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/student");
        this.students = null;
        this.students = response.data.student;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data pengguna";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async deleteStudent(studentId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/student/${studentId}`, { withCredentials: true });
        this.students = null;
        await this.fetchStudents();
        this.users = null;
        await this.fetchUsers();
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus siswa";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async addStudent(student) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post("/student", student, {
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

    async updateStudent(studentId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.patch(`/student/${studentId}`, data);
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update siswa";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.users = null;
      this.students = null;
      this.classes = null;
      this.error = null;
      setTimeout(() => {
        localStorage.removeItem("students");
      }, 50);
    },
  },

  persist: {
    key: "students",
    storage: localStorage,
  },
});
