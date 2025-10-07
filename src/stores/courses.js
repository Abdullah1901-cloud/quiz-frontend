import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "./ui";

export const coursesData = defineStore("courses", {
  state: () => ({
    courses: null,
    error: null,
  }),

  actions: {
    async fetchCourses() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/courses");
        this.courses = null;
        this.courses = response.data.courses;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data mata pelajaran";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async deleteCourse(courseId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/course/${courseId}`, { withCredentials: true });
        this.courses = null;
        await this.fetchCourses();
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus mata pelajaran";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async addCourse(course) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post("/course", course, {
          withCredentials: true,
        });
        return response; // ✅ Return response agar bisa diakses oleh component yang memanggilnya
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menambahkan mata pelajaran";
        console.error(err);
        throw err; // agar bisa ditangkap di component
      } finally {
        ui.hideLoading();
      }
    },

    async updateCourse(courseId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.patch(`/course/${courseId}`, data);
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update mata pelajaran";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.courses = null;
      this.error = null;
      setTimeout(() => {
        localStorage.removeItem("courses");
      }, 50);
    },
  },

  persist: {
    key: "courses",
    storage: localStorage,
  },
});
