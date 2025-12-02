<script setup>
import { ref, onMounted, watch } from 'vue';
import api from '@/plugins/axios';
import Loading from 'vue-loading-overlay';
import { useGenreStore } from '@/stores/genre';
import { useRouter } from 'vue-router';

const router = useRouter();
const genreStore = useGenreStore();

const movies = ref([]);
const isLoading = ref(false);
const searchTerm = ref("");

const currentPage = ref(1);
const totalPages = ref(1);

const listMovies = async (genreId) => {
  genreStore.setCurrentGenreId(genreId);
  searchTerm.value = "";

  isLoading.value = true;
  currentPage.value = 1;

  const response = await api.get("discover/movie", {
    params: {
      with_genres: genreId,
      language: "pt-BR",
      page: currentPage.value,
    },
  });

  movies.value = response.data.results;
  totalPages.value = response.data.total_pages;

  isLoading.value = false;
};

// ➕ Carrega mais páginas
const loadMore = async () => {
  if (currentPage.value >= totalPages.value) return;

  currentPage.value++;

  isLoading.value = true;
  const response = await api.get("discover/movie", {
    params: {
      with_genres: genreStore.currentGenreId,
      language: "pt-BR",
      page: currentPage.value,
    },
  });

  movies.value.push(...response.data.results);
  isLoading.value = false;
};

// 🔍 Busca filmes pelo nome
const searchMovies = async () => {
  if (!searchTerm.value.trim()) return;

  isLoading.value = true;
  const response = await api.get("search/movie", {
    params: {
      query: searchTerm.value,
      language: "pt-BR",
    },
  });

  movies.value = response.data.results;
  totalPages.value = 1; // desativa botão
  isLoading.value = false;
};

// limpa resultados se apagar a busca
watch(searchTerm, (value) => {
  if (value.length === 0) {
    movies.value = [];
  }
});

onMounted(async () => {
  isLoading.value = true;
  await genreStore.getAllGenres("movie");
  isLoading.value = false;
});

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("pt-BR") : "—";

function openMovie(movieId) {
  router.push({ name: "MovieDetails", params: { movieId } });
}
</script>
<template>

  <!-- Lista de gêneros -->

<div class="top-bar">
  <ul class="genre-list">
    <li
      v-for="genre in genreStore.genres"
      :key="genre.id"
      @click="listMovies(genre.id)"
      class="genre-item"
      :class="{ active: genre.id === genreStore.currentGenreId }"
    >
      {{ genre.name }}
    </li>
  </ul>

  <div class="header-search">
    <input
      type="text"
      placeholder="Buscar filmes..."
      v-model="searchTerm"
      @keyup.enter="searchMovies"
    />
    <button @click="searchMovies">Buscar</button>
  </div>
</div>

  <Loading v-model:active="isLoading" is-full-page />

  <div class="movie-list">
    <div v-for="movie in movies" :key="movie.id" class="movie-card">
      <img
        :src="`https://image.tmdb.org/t/p/w500${movie.poster_path}`"
        :alt="movie.title"
        @click="openMovie(movie.id)"
      />

      <div class="movie-details">
        <p class="movie-title">{{ movie.title }}</p>
        <p class="movie-release-date">{{ formatDate(movie.release_date) }}</p>

        <!-- evita “desconhecido” -->
        <p v-if="movie.original_title" class="movie-original">
          {{ movie.original_title }}
        </p>
      </div>
    </div>
  </div>
  <button
  v-if="currentPage < totalPages"
  @click="loadMore"
  class="load-more"
>
  Carregar mais
</button>

</template>

<style scoped>

/* ======== CARDS DE FILMES (estilo bonito restaurado) ======== */

.movie-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 2.2rem;
  padding: 0 2rem 3rem;
}

.movie-card {
  background: #111;
  border-radius: 14px;
  padding: 1rem;
  box-shadow: 0 0 12px rgba(255, 123, 0, 0.25);
  transition: 0.2s ease;
  cursor: pointer;
  text-align: center;
}

.movie-card:hover {
  transform: scale(1.04);
  box-shadow: 0 0 25px rgba(255, 123, 0, 0.6);
}

.movie-card img {
  width: 100%;
  border-radius: 10px;
  margin-bottom: 0.8rem;
  transition: 0.2s ease;
}

.movie-card img:hover {
  transform: scale(1.05);
}

.movie-title {
  font-weight: bold;
  margin-top: 0.3rem;
  color: #ff7b00;
}

.movie-release-date {
  font-size: 0.9rem;
  color: #ccc;
}

.movie-original {
  font-size: 0.8rem;
  color: #bbb;
}

/* ====== LINHA SUPERIOR: Gêneros + Busca ====== */

.top-bar {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem 2rem;
  gap: 2rem;
}

/* Lista de gêneros alinhada à esquerda */
.genre-list {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  list-style: none;
  padding: 0;
  margin: 0;
  align-items: center;
}

/* Botões de gênero */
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

/* Selecionado */
.genre-item.active {
  background: #fff;
  color: #000;
  border: 2px solid #ff7b00;
  font-weight: 900;
}

/* ====== Barra de busca alinhada à direita ====== */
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

.load-more {
  margin: 2rem auto;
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
