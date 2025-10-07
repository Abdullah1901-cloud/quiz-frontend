import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "./ui";

export const classData = defineStore("classes", {
  state: () => ({
    classes: null,
    error: null,
  }),

  actions: {
    async fetchClasses() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/class");
        this.classes = null;
        this.classes = response.data.classes;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data kelas";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async deleteClass(classId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/class/${classId}`, { withCredentials: true });
        this.classes = null;
        await this.fetchClasses();
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus kelas";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async addClass(kelas) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post("/class", kelas, {
          withCredentials: true,
        });
        return response; // ✅ Return response agar bisa diakses oleh component yang memanggilnya
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menambahkan kelas";
        console.error(err);
        throw err; // agar bisa ditangkap di component
      } finally {
        ui.hideLoading();
      }
    },

    async updateClass(classId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.patch(`/class/${classId}`, data);
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update kelas";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.classes = null;
      this.error = null;
      setTimeout(() => {
        localStorage.removeItem("classes");
      }, 50);
    },
  },

  persist: {
    key: "classes",
    storage: localStorage,
  },
});
