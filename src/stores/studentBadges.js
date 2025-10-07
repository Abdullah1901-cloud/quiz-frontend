import { defineStore } from "pinia";
import axios from "axios";
import { useUiStore } from "./ui";

export const useStudentBadgesStore = defineStore("studentBadges",{
    state:() =>({
        studentBadges:null,
        badges:null,
    }),
    actions:{
        async fetchAllStudentBadges (){
            const uiStore = useUiStore();
            uiStore.showLoading();
            try{
                this.studentBadges = null; // Clear existing badges
                const response = await axios.get('/student-badges');
                this.studentBadges = response.data;
            }catch(error){
                console.error("Error fetching student badges:", error);
            }finally{
                uiStore.hideLoading();
            }
        },
        async fetchAllBadges(){
            const uiStore = useUiStore();
            uiStore.showLoading();
            try{
                this.badges = null; // Clear existing badges
                const response = await axios.get('/get-all-badges');
                this.badges = response.data;
            }catch(error){
                console.error("Error fetching badges:", error);
            }finally{
                uiStore.hideLoading();
            }
        },
        async deleteStudentBadges(userId, badgeId){
            const uiStore = useUiStore();
            uiStore.showLoading();
            try{
                await axios.delete(`/student-badges/${userId}/${badgeId}`);
                this.fetchAllStudentBadges();
            }catch(error){
                console.error("Error deleting student badge:", error);
            }finally{
                uiStore.hideLoading();
            }
        }
    }
})