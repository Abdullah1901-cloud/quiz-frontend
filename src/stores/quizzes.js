import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "./ui";

export const quizzesData = defineStore("quizzes", {
  state: () => ({
    activeQuizzes: null,
    pastQuizzes: null,
    futureQuizzes: null,
    allQuizzes: null,
    quizWithQuestions: null,
    quizzes: null,
    resultQuizzes: null,
    error: null,
  }),

  actions: {
    async fetchResultQuizzes() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get('/quizzes-summary', {
          withCredentials: true,
        });
        this.resultQuizzes = null;
        this.resultQuizzes = response.data;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async fetchActiveQuizzes(id) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quizzes/active/${id}`, {
          withCredentials: true,
        });
        this.activeQuizzes = null;
        this.activeQuizzes = response.data.activeQuizzes;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async fetchQuizWithQuestions(id) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quizz/with-questions/${id}`, {
          withCredentials: true,
        });
        this.quizWithQuestions = null;
        this.quizWithQuestions = response.data.quizz;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async fetchQuizzess() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get('/quizzes', {
          withCredentials: true,
        });
        this.quizzes = null;
        this.quizzes = response.data.quizzes;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async fetchQuizzes(id) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quizzes/${id}`, {
          withCredentials: true,
        });
        this.quizzes = null;
        this.quizzes = response.data.quizzes;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async fetchAllQuizzes() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get('/get-all-quizzes', {
          withCredentials: true,
        });
        this.allQuizzes = null;
        this.allQuizzes = response.data?.quizzes;
        console.log("All Quiz: ",response.data.quizzes); // Debug cek isi allQuizzes
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async fetchPastQuizzes(id) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quizzes/past/${id}`, {
          withCredentials: true,
        });
        this.pastQuizzes = null;
        this.pastQuizzes = response.data.pastQuizzes;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async fetchFutureQuizzes(id) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get(`/quizzes/future/${id}`, {
          withCredentials: true,
        });
        this.futureQuizzes = null;
        this.futureQuizzes = response.data.futureQuizzes;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal mengambil data kuis";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },

    async deleteQuizzPhoto(quizzId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/quizz/photo/${quizzId}`, {
          withCredentials: true,
        });
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus kuis";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async uploadQuizzPhoto(quizzId, formData) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        const response = await axios.patch(`/quizz/photo/${quizzId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        return response;
      } catch (err) {
        return err;
      } finally {
        ui.hideLoading();
      }
    },
    async deleteQuizz(quizzId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/quizz/${quizzId}`, { withCredentials: true });
        this.quizzes = null;
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus kuis";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async deleteQuizzPermanent(quizzId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.delete(`/quizz/permanent/${quizzId}`, { withCredentials: true });
        await this.fetchQuizzess();
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menghapus kuis";
        console.error(err);
        throw err; // agar bisa ditangani di komponen jika perlu
      } finally {
        ui.hideLoading();
      }
    },
    async addQuizz(quizz) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post("/quizz", quizz, {
          withCredentials: true,
        });
        return response; // ✅ Return response agar bisa diakses oleh component yang memanggilnya
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menambahkan user";
        console.error(err);
        throw err; // agar bisa ditangkap di component
      } finally {
        ui.hideLoading();
      }
    },
    async cloneQuizz(quizzId, quizz) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post(`/quizz/${quizzId}/clone`, quizz, {
          withCredentials: true,
        });
        return response; // ✅ Return response agar bisa diakses oleh component yang memanggilnya
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menambahkan user";
        console.error(err);
        throw err; // agar bisa ditangkap di component
      } finally {
        ui.hideLoading();
      }
    },

    async updateQuizz(quizzId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const res = await axios.patch(`/quizz/${quizzId}`, data);
        return res;
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update kuis";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },
    async updateQuizz(quizzId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const res = await axios.patch(`/quizz/${quizzId}`, data);
        return res;
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update kuis";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },
    async downloadPdf(study_material,teacher_name,class_name,courses_name,start, student_list) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post(
            '/download/pdf', // route backend
            {
                study_material: study_material,
                teacher_name: teacher_name,
                class_name: class_name,
                courses_name: courses_name,
                start: start,
                student_list: student_list,
            },
            { responseType: 'blob' }
        );
        return response;
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal download PDF";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.quizzes = null;
      this.error = null;
      this.activeQuizzes = null;
      this.pastQuizzes = null;
      this.futureQuizzes = null;
      this.quizWithQuestions = null;
      this.resultQuizzes = null;
      this.allQuizzes = null;
      // setTimeout(() => {
      //   localStorage.removeItem("quizzes");
      // }, 50);
    },
  },
});
