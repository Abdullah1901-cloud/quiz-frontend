import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "@/stores/ui";

export const studentQuizz = defineStore("studentQuizz", {
  state: () => ({
    activeQuizzes: null,
    historyQuizzes: null,
    historyQuizDetails:null,
    error: null,
  }),

  actions: {
    async fetchActiveQuizzes() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get('/quizzes/students', {
          withCredentials: true,
        });
        this.activeQuizzes = null;
        this.activeQuizzes = response.data.quizzes;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },    
    async fetchHistoryQuizzes() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get('/quiz-attempts', {
          withCredentials: true,
        });
        this.historyQuizzes = null;
        this.historyQuizzes = response.data.result;
        console.log(this.historyQuizzes);
        console.log(response.data);
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    }, 
    async fetchHistoryQuizWithQuestions(quiz_id) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quiz-attempts/${quiz_id}`, {
          withCredentials: true,
        });
        this.historyQuizDetails = null;
        this.historyQuizDetails = response.data.result[0];
        console.log(this.historyQuizDetails);
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    }, 

    $reset() {
      this.error = null;
      this.futureQuizzes = null;
      this.historyQuizzes = null;
    },
},
});