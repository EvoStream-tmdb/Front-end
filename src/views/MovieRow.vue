<script setup>
defineProps({
  title: String,
  movies: Array,
});
</script>

<template>
  <section class="row">
    <h2 class="row-title">{{ title }}</h2>

    <div class="movies-row">
      <div
        v-for="m in movies"
        :key="m.id"
        class="movie-card"
      >
        <img
          :src="`https://image.tmdb.org/t/p/w500${m.poster_path}`"
          :alt="m.title"
          loading="lazy"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.row {
  margin-bottom: 28px;
}

.row-title {
  font-size: 1.4rem;
  margin-bottom: 10px;
  font-weight: bold;
}

.movies-row {
  display: flex;
  overflow-x: auto;
  gap: 12px;
  padding-bottom: 8px;
}

.movies-row::-webkit-scrollbar {
  display: none;
}

.movie-card {
  min-width: 170px;
  height: 260px;
  border-radius: 7px;
  overflow: hidden;
  cursor: pointer;
  transition: transform .3s ease;
}

.movie-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.movie-card:hover {
  transform: scale(1.08);
}
</style>
