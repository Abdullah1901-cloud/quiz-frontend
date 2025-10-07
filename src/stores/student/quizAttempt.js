import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "@/stores/ui";

export const quizAttempt = defineStore("quizAttempt", {
  state: () => ({
    quiz:null,
    quizAttemptUuid: null,
    question:null,
    error: null,
  }),

  actions: {
    async startQuiz(quizId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quiz-attempts/${quizId}/start`, {
          withCredentials: true,
        });
        this.quizAttemptUuid = null;
        this.quizAttemptUuid = response.data.quiz?.attempt_uuid;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async getQuizWithQuestion(attemptUuid) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quiz-attempts/student/${attemptUuid}`, {
          withCredentials: true,
        });
        this.quiz = null;
        this.question = null;
        this.quiz = response.data.quiz;
        this.question = response.data.questions;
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
      this.quiz = null;
      this.question = null;
      setTimeout(() => {
        localStorage.removeItem("quizAttempt");
      }, 50);
    },
},
persist: {
    key: "quizAttempt",
    storage: localStorage,
  },
});