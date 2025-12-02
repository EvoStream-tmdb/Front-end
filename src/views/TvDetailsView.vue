<script setup>
import { defineProps, onMounted, ref } from 'vue';
import { useTvStore } from '@/stores/tv';
import api from '@/plugins/axios';

const tvStore = useTvStore();

const props = defineProps({
  tvId: {
    type: Number,
    required: true,
  },
});

// --- Elenco e Equipe Técnica ---
const cast = ref([]);
const crew = ref([]);

async function fetchCredits(tvId) {
  try {
    const response = await api.get(`tv/${tvId}/credits`, {
      params: { language: "pt-BR" }
    });

    cast.value = response.data.cast.slice(0, 20);
    crew.value = response.data.crew;

  } catch (err) {
    console.error("Erro ao carregar créditos:", err);
  }
}

onMounted(async () => {
  await tvStore.getTvDetail(props.tvId);
  await fetchCredits(props.tvId);
});

function goBack() {
  window.history.back();
}
</script>

<template>
  <div class="details-bg" :style="{
    backgroundImage: `url(https://image.tmdb.org/t/p/original${tvStore.currentTv.backdrop_path})`
  }">
    <div class="overlay"></div>

    <div class="content">

      <!-- Poster -->
      <img class="poster" :src="`https://image.tmdb.org/t/p/w500${tvStore.currentTv.poster_path}`"
        :alt="tvStore.currentTv.name" />

      <!-- Informações -->
      <div class="info">

        <!-- Título + Botão Voltar -->
        <div class="title-row">
          <h1>{{ tvStore.currentTv.name }}</h1>

          <button class="back-button-inline" @click="goBack">
            ⬅ Voltar
          </button>

        </div>

        <p class="tagline">{{ tvStore.currentTv.tagline }}</p>

        <p class="overview">{{ tvStore.currentTv.overview }}</p>

        <div class="info-grid">
          <p><strong>Primeira exibição:</strong> {{ tvStore.currentTv.first_air_date }}</p>
          <p><strong>Avaliação:</strong> {{ tvStore.currentTv.vote_average }}</p>
          <p><strong>Episódios:</strong> {{ tvStore.currentTv.number_of_episodes }}</p>
          <p><strong>Temporadas:</strong> {{ tvStore.currentTv.number_of_seasons }}</p>
        </div>

        <!-- Produtoras -->
        <h2>Produtoras</h2>
        <div class="companies">
          <template v-for="company in tvStore.currentTv.production_companies" :key="company.id">
            <img v-if="company.logo_path" :src="`https://image.tmdb.org/t/p/w200${company.logo_path}`"
              :alt="company.name" />
            <p v-else>{{ company.name }}</p>
          </template>
        </div>

      </div>
    </div>
  </div>

  <!-- ======================= ELENCO ======================= -->
  <div class="section">
    <h2>Elenco</h2>

    <div class="people-list">
      <div v-for="actor in cast" :key="actor.id" class="person-card">
        <img :src="actor.profile_path
          ? `https://image.tmdb.org/t/p/w200${actor.profile_path}`
          : '/no-image.jpg'" :alt="actor.name" />

        <p class="person-name">{{ actor.name }}</p>
        <p class="person-role">{{ actor.character }}</p>
      </div>
    </div>
  </div>

  <!-- ======================= EQUIPE TÉCNICA ======================= -->
  <div class="section">
    <h2>Equipe Técnica</h2>

    <div class="crew-list">
      <div v-for="member in crew" :key="member.credit_id" class="crew-item">
        <span class="crew-job">{{ member.job }}</span>
        —
        <span class="crew-name">{{ member.name }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.back-button-inline {
  padding: 8px 14px;
  background: #ff9800;
  color: white;
  border-radius: 8px;
  font-weight: bold;
  text-decoration: none;
  transition: 0.2s;
  white-space: nowrap;
}

.back-button-inline:hover {
  background: #e08600;
  transform: scale(1.03);
}

/* Fundo com blur + imagem */
.details-bg {
  position: relative;
  background-size: cover;
  background-position: center;
  padding: 4rem 2rem;
}

.overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(10px);
}

/* Conteúdo principal */
.content {
  position: relative;
  display: flex;
  gap: 3rem;
  z-index: 10;
  max-width: 1200px;
  margin: auto;
}

/* Poster */
.poster {
  width: 320px;
  border-radius: 16px;
  box-shadow: 0 0 40px rgba(0, 0, 0, 0.8);
}

/* Informações */
.info {
  max-width: 700px;
}

h1 {
  font-size: 2.8rem;
  color: #ff7b00;
  margin-bottom: 1rem;
}

.tagline {
  font-style: italic;
  color: #ffce8a;
  margin-bottom: 1.5rem;
}

.overview {
  line-height: 1.6;
  font-size: 1.1rem;
  margin-bottom: 1.5rem;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem;
  margin-bottom: 2rem;
}

h2 {
  color: #ff7b00;
  margin: 2rem 0 1rem;
}

/* Produtoras */
.companies {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
}

.companies img {
  background: #fff;
  padding: 8px;
  border-radius: 10px;
  max-height: 50px;
}

/* ======== ELENCO ======== */
.section {
  padding: 2rem;
}

.people-list {
  display: flex;
  gap: 1.5rem;
  overflow-x: auto;
  padding-bottom: 1rem;
}

.person-card {
  min-width: 160px;
  text-align: center;
  background: #111;
  padding: 1rem;
  border-radius: 12px;
  box-shadow: 0 0 12px rgba(255, 123, 0, 0.5);
}

.person-card img {
  width: 100%;
  border-radius: 10px;
  margin-bottom: 0.5rem;
}

.person-name {
  font-weight: bold;
  color: #fff;
}

.person-role {
  font-size: 0.9rem;
  color: #bbb;
}

/* ======== CREW ======== */

.crew-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.crew-item {
  padding: 0.7rem 1rem;
  background: #1a1a1a;
  border-radius: 10px;
}

.crew-job {
  font-weight: bold;
  color: #ff7b00;
}

.crew-name {
  color: #fff;
}
</style>
