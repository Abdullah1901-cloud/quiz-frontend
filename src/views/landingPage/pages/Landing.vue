<script setup>
// Import Components
import Hero from "../components/Hero.vue";
import Panduan from "../components/Panduan.vue";
import About from "../components/About.vue";
import Faq from "../components/Faq.vue";
import Contact from "../components/Contact.vue";
import Header from "../components/Header.vue";
import Footer from "../components/Footer.vue";

console.log("App component loaded");
</script>

<template>
  <!-- Header Section -->
  <Header />
  <!-- Hero Section -->
  <Hero />
  <!-- Panduan Section -->
  <Panduan />
  <!-- FAQ Section -->
  <Faq />
  <!-- About Section -->
  <About />
  <!-- Contact Section -->
  <Contact />
  <!-- Footer Section -->
  <Footer />
</template>
