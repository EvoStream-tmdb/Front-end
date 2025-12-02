<script setup>
import { ref, onMounted, watch } from 'vue';
import api from '@/plugins/axios';
import Loading from 'vue-loading-overlay';
import { useGenreStore } from '@/stores/genre';
import { useRouter } from 'vue-router';

const router = useRouter();
const genreStore = useGenreStore();

const series = ref([]);
const isLoading = ref(false);
const searchTerm = ref("");

const currentPage = ref(1);
const totalPages = ref(1);

// ===== LISTA SÉRIES POR GÊNERO =====
const listSeries = async (genreId) => {
  genreStore.setCurrentGenreId(genreId);
  searchTerm.value = "";
  isLoading.value = true;

  currentPage.value = 1;

  const response = await api.get("discover/tv", {
    params: {
      with_genres: genreId,
      language: "pt-BR",
      page: currentPage.value,
    },
  });

  series.value = response.data.results;
  totalPages.value = response.data.total_pages;
  isLoading.value = false;
};

// ===== CARREGAR MAIS PÁGINAS =====
const loadMore = async () => {
  if (currentPage.value >= totalPages.value) return;

  currentPage.value++;

  isLoading.value = true;
  const response = await api.get("discover/tv", {
    params: {
      with_genres: genreStore.currentGenreId,
      language: "pt-BR",
      page: currentPage.value,
    },
  });

  series.value.push(...response.data.results);
  isLoading.value = false;
};

// ===== BUSCA =====
const searchSeries = async () => {
  if (!searchTerm.value.trim()) return;

  isLoading.value = true;

  const response = await api.get("search/tv", {
    params: {
      query: searchTerm.value,
      language: "pt-BR",
    },
  });

  series.value = response.data.results;

  // Desativa o botão de carregar mais
  totalPages.value = 1;
  currentPage.value = 1;

  isLoading.value = false;
};

// Limpa a lista ao deletar a busca
watch(searchTerm, (value) => {
  if (value.length === 0) {
    series.value = [];
  }
});

onMounted(async () => {
  isLoading.value = true;
  await genreStore.getAllGenres("tv");
  isLoading.value = false;
});

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("pt-BR") : "—";

function openTv(id) {
  router.push({ name: "TvDetails", params: { tvId: id } });
}
</script>

<template>
  <div class="top-bar">
    <!-- Gêneros -->
    <ul class="genre-list">
      <li
        v-for="genre in genreStore.genres"
        :key="genre.id"
        class="genre-item"
        @click="listSeries(genre.id)"
        :class="{ active: genre.id === genreStore.currentGenreId }"
      >
        {{ genre.name }}
      </li>
    </ul>

    <!-- Barra de busca -->
    <div class="header-search">
      <input
        type="text"
        placeholder="Buscar séries..."
        v-model="searchTerm"
        @keyup.enter="searchSeries"
      />
      <button @click="searchSeries">Buscar</button>
    </div>
  </div>

  <!-- Loader -->
  <Loading v-model:active="isLoading" is-full-page />

  <!-- Lista de séries -->
  <div class="tv-list">
    <div class="tv-card" v-for="serie in series" :key="serie.id">
      <img
        :src="`https://image.tmdb.org/t/p/w500${serie.poster_path}`"
        :alt="serie.name"
        @click="openTv(serie.id)"
      />

      <div class="tv-details">
        <p class="tv-title">{{ serie.name }}</p>
        <p class="tv-release-date">{{ formatDate(serie.first_air_date) }}</p>

        <p v-if="serie.original_name" class="tv-original">
          {{ serie.original_name }}
        </p>
      </div>
    </div>
  </div>

  <!-- Botão Carregar Mais -->
  <button
    v-if="currentPage < totalPages"
    @click="loadMore"
    class="load-more"
  >
    Carregar mais
  </button>
</template>

<style scoped>
/* ===== CARDS ===== */

.tv-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 2.2rem;
  padding: 0 2rem 3rem;
}

.tv-card {
  background: #111;
  border-radius: 14px;
  padding: 1rem;
  box-shadow: 0 0 12px rgba(255, 123, 0, 0.25);
  transition: 0.2s ease;
  cursor: pointer;
  text-align: center;
}

.tv-card:hover {
  transform: scale(1.04);
  box-shadow: 0 0 25px rgba(255, 123, 0, 0.6);
}

.tv-card img {
  width: 100%;
  border-radius: 10px;
  margin-bottom: 0.8rem;
  transition: 0.2s ease;
}

.tv-card img:hover {
  transform: scale(1.05);
}

.tv-title {
  font-weight: bold;
  margin-top: 0.3rem;
  color: #ff7b00;
}

.tv-release-date {
  font-size: 0.9rem;
  color: #ccc;
}

.tv-original {
  font-size: 0.8rem;
  color: #bbb;
}

/* ===== TOPO ===== */

.top-bar {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem 2rem;
  gap: 2rem;
}

.genre-list {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  list-style: none;
  padding: 0;
  margin: 0;
  align-items: center;
}

.genre-item {
  background: #ff7b00;
  padding: 0.6rem 1.2rem;
  border-radius: 1rem;
  color: #000;
  font-weight: bold;
  transition: 0.2s;
  cursor: pointer;
  font-size: 1rem;
  white-space: nowrap;
}

.genre-item:hover {
  background: #ff9933;
  transform: scale(1.08);
  box-shadow: 0 0 0.6rem #ff7b00;
}

.genre-item.active {
  background: #fff;
  color: #000;
  border: 2px solid #ff7b00;
  font-weight: 900;
}

/* ===== BUSCA ===== */

.header-search {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.header-search input {
  width: 320px;
  padding: 0.7rem 1rem;
  border-radius: 10px;
  border: 2px solid #ff7b00;
  outline: none;
  background: #000;
  color: #fff;
  font-size: 1rem;
}

.header-search button {
  background: #ff7b00;
  color: #000;
  padding: 0.7rem 1.2rem;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-weight: bold;
  transition: 0.2s;
}

.header-search button:hover {
  background: #ff9933;
  transform: scale(1.05);
}

/* ===== BOTÃO CARREGAR MAIS ===== */

.load-more {
  margin: 2rem auto 4rem;
  display: block;
  padding: 0.8rem 2rem;
  background: #ff7b00;
  color: #000;
  font-weight: bold;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: 0.2s;
}

.load-more:hover {
  background: #ff9933;
  transform: scale(1.05);
}
</style>
