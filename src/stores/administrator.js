import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "./ui";

export const adminsData = defineStore("admins", {
  state: () => ({
    users: null,
    admins: null,
    error: null,
  }),

  actions: {
    async fetchUsers() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/users/administrator", {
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
    async fetchAdmins() {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.get("/administrator");
        this.admins = response.data.admin;
      } catch (err) {
        this.error =
          err.response?.data?.message || "Gagal mengambil data pengguna";
        console.error(err);
        throw err;
      } finally {
        ui.hideLoading();
      }
    },
    async deleteAdmin(adminId) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;

      try {
        await axios.delete(`/administrator/${adminId}`, {
          withCredentials: true,
        });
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
    async addAdmin(admin) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        const response = await axios.post("/administrator", admin, {
          withCredentials: true,
        });
        this.users = null;
        await this.fetchUsers();
        await this.fetchAdmins(); // refresh data admins agar sinkron
        return response; // ✅ Return response agar bisa diakses oleh component yang memanggilnya
      } catch (err) {
        this.error = err.response?.data?.message || "Gagal menambahkan admin";
        console.error(err);
        throw err; // agar bisa ditangkap di component
      } finally {
        ui.hideLoading();
      }
    },

    async updateAdmin(adminId, data) {
      const ui = useUiStore();
      ui.showLoading();
      this.error = null;
      try {
        await axios.patch(`/administrator/${adminId}`, data);
      } catch (error) {
        this.error = error.response?.data?.message || "Gagal update admin";
        throw error; // agar bisa ditangani di komponen (frontend)
      } finally {
        ui.hideLoading();
      }
    },

    $reset() {
      this.users = null;
      this.admins = null;
      this.error = null;
      setTimeout(() => {
        localStorage.removeItem("admins");
      }, 50); // bisa disesuaikan (20–100ms)
    },
  },

  persist: {
    key: "admins",
    storage: localStorage,
  },
});
