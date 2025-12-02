import { reactive, computed } from 'vue';
import { defineStore } from 'pinia';
import api from '@/plugins/axios';

export const useGenreStore = defineStore('genre', () => {
  const state = reactive({
    genres: [],
    currentGenreId: "80,99", // já inicia com crime + documentário
  });

  const genres = computed(() => state.genres);
  const currentGenreId = computed(() => state.currentGenreId);

  const getGenreName = (id) => {
    const genre = state.genres.find((g) => g.id === id);
    return genre ? genre.name : 'Desconhecido';
  };

  const getAllGenres = async (type) => {
    const response = await api.get(`genre/${type}/list?language=pt-BR`);

    state.genres = response.data.genres.filter(g => [80, 99].includes(g.id));
  };

  const setCurrentGenreId = () => {
    state.currentGenreId = "80,99";
  };

  return { genres, currentGenreId, getAllGenres, getGenreName, setCurrentGenreId };
});
