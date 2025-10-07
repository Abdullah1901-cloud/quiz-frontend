import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "@/stores/ui";

export const studentProfile = defineStore("studentProfile", {
  state: () => ({
    studentProfileDetails: null,
    error: null,
  }),

  actions: {
    async fetchStudentProfile() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get('/student/details', {
          withCredentials: true,
        });
        this.studentProfileDetails = null;
        this.studentProfileDetails = response.data.student;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data detail siswa";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },

    // $reset() {
    //   this.error = null;
    //   this.studentProfileDetails = null;
    // },
},
});