import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "./ui";

export const leaderboard = defineStore("leaderboard", {
  state: () => ({
    students: null,
    error: null,
  }),

  actions: {
    async fetchStudents(filters = {}) {
      const ui = useUiStore();
      ui.showLoading();
      try {
        const params = new URLSearchParams();

        if (filters.timeFilter)
          params.append("time_filter", filters.timeFilter);
        if (filters.gradeFilter) {
          params.append("filter_by", "tingkat_kelas");
          params.append("filter_value", filters.gradeFilter);
        }
        if (filters.classFilter) {
          params.append("filter_by", "kelas");
          params.append("filter_value", filters.classFilter);
        }

        const res = await axios.get(`/student/leaderboard?${params.toString()}`);
        this.students = res.data.students;
      } catch (err) {
        console.error("Gagal fetch leaderboard:", err);
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.students = null;
      this.error = null;
    },
  },
});
