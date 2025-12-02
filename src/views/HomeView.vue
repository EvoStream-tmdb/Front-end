<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/plugins/axios'

/* ----- CONSTANTES DE GÊNERO ----- */
const GENRE_CRIME = 80
const GENRE_DOC = 99

/* ----- REFS ----- */
const hero = ref(null)

const crimeList = ref([])
const docList = ref([])
const popularList = ref([])

const continueWatching = ref([])

/* === NOVAS LISTAS (Atores e Diretores) === */
const actorsList = ref([])
const directorsList = ref([])

/* Refs dos carrosséis */
const refActors = ref(null)
const refDirectors = ref(null)

/* === FETCH: Atores Populares === */
async function fetchActors() {
  const { data } = await api.get('/person/popular', {
    params: { language: 'pt-BR' },
  })

  // Apenas pessoas com foto e conhecidas por atuar
  actorsList.value = data.results
    .filter((p) => p.profile_path && p.known_for_department === 'Acting')
    .slice(0, 20)
}

async function fetchDirectors() {
  try {
    // 1. Buscar filmes populares
    const popularMovies = await api.get("movie/popular", {
      params: { language: "pt-BR" }
    });

    const movies = popularMovies.data.results.slice(0, 20); // 20 filmes suficientes

    let directorMap = new Map();

    // 2. Para cada filme, buscar créditos
    for (const movie of movies) {
      const credits = await api.get(`movie/${movie.id}/credits`);

      // 3. Filtrar diretores reais
      const directors = credits.data.crew.filter(
        (person) => person.job === "Director" && person.profile_path
      );

      // 4. Adicionar ao Map (evita duplicados)
      directors.forEach((director) => {
        directorMap.set(director.id, director);
      });
    }

    // 5. Transformar em array
    let directorsArray = Array.from(directorMap.values());

    // 6. Ordenar por popularidade
    directorsArray.sort((a, b) => b.popularity - a.popularity);

    // 7. Limitar a 20 diretores
    directorsList.value = directorsArray.slice(0, 20);

  } catch (err) {
    console.error("Erro ao buscar diretores melhorados:", err);
  }
}

/* Carrosséis (refs) */
const refCrime = ref(null)
const refDoc = ref(null)
const refPopular = ref(null)
const refContinue = ref(null)

const router = useRouter()

/* ----- HERO CARROSSEL ----- */
const heroIndex = ref(0)
const heroList = ref([])

function startHeroCarousel() {
  if (!heroList.value.length) return

  setInterval(() => {
    heroIndex.value = (heroIndex.value + 1) % heroList.value.length
    hero.value = heroList.value[heroIndex.value]
  }, 6000)
}

/* Hero setas manuais */
function heroPrev() {
  heroIndex.value = (heroIndex.value - 1 + heroList.value.length) % heroList.value.length
  hero.value = heroList.value[heroIndex.value]
}

function heroNext() {
  heroIndex.value = (heroIndex.value + 1) % heroList.value.length
  hero.value = heroList.value[heroIndex.value]
}

/* ----- LOCAL STORAGE (Continuar Assistindo) ----- */
const LS_KEY = 'tmdb_continue_watching_v1'

function loadContinue() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    continueWatching.value = raw ? JSON.parse(raw) : []
  } catch {
    continueWatching.value = []
  }
}

function saveContinue() {
  localStorage.setItem(LS_KEY, JSON.stringify(continueWatching.value))
}

function markContinue(movie) {
  if (!movie || !movie.id) return

  const entry = {
    id: movie.id,
    title: movie.title || movie.name,
    poster_path: movie.poster_path,
    timestamp: Date.now(),
  }

  continueWatching.value = [
    entry,
    ...continueWatching.value.filter((m) => m.id !== movie.id),
  ].slice(0, 15)

  saveContinue()
}

function removeContinue(id) {
  continueWatching.value = continueWatching.value.filter((m) => m.id !== id)
  saveContinue()
}

/* ---------------------------------------------------
   SCROLL COM LOOPING INFINITO (ESTILO NETFLIX)
--------------------------------------------------- */
function scroll(refEl, direction) {
  const el = refEl?.value
  if (!el) return

  const amount = 400
  const maxScroll = el.scrollWidth - el.clientWidth

  if (direction === 'left') {
    if (el.scrollLeft <= 0) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' })
    } else {
      el.scrollBy({ left: -amount, behavior: 'smooth' })
    }
  }

  if (direction === 'right') {
    if (el.scrollLeft >= maxScroll - 5) {
      el.scrollTo({ left: 0, behavior: 'smooth' })
    } else {
      el.scrollBy({ left: amount, behavior: 'smooth' })
    }
  }
}

/* ----- AÇÃO ----- */
function openDetails(id) {
  router.push({ name: 'MovieDetails', params: { movieId: Number(id) } })
}

/* ----- FETCHES ----- */
async function fetchCrime() {
  const { data } = await api.get('/discover/movie', {
    params: {
      with_genres: GENRE_CRIME,
      sort_by: 'popularity.desc',
      language: 'pt-BR',
    },
  })
  crimeList.value = data.results
}

async function fetchDocs() {
  const { data } = await api.get('/discover/movie', {
    params: {
      with_genres: GENRE_DOC,
      sort_by: 'popularity.desc',
      language: 'pt-BR',
    },
  })
  docList.value = data.results
}

async function fetchPopular() {
  const { data } = await api.get('/movie/popular', {
    params: { language: 'pt-BR' },
  })

  popularList.value = data.results.filter(
    (m) => m.genre_ids.includes(GENRE_CRIME) || m.genre_ids.includes(GENRE_DOC),
  )
}

/* ----- HERO DINÂMICO ----- */
function defineHero() {
  const all = [...popularList.value, ...crimeList.value, ...docList.value]

  heroList.value = all.filter((m) => m.backdrop_path).slice(0, 8)

  hero.value = heroList.value[0] || null
}

/* ---------------------------------------------------
   FALLBACK DAS SETAS (AGORA COM LOOPING TAMBÉM)
--------------------------------------------------- */

function attachCarouselFallback() {
  nextTick(() => {
    const sections = document.querySelectorAll('.carousel-section')

    sections.forEach((section) => {
      const track = section.querySelector('.carousel-track')
      const btnLeft = section.querySelector('.carousel-btn.left')
      const btnRight = section.querySelector('.carousel-btn.right')

      if (!track) return

      /* NOVO doScroll com looping */
      const doScroll = (direction) => {
        const amount = Math.round(track.clientWidth * 0.6)
        const maxScroll = track.scrollWidth - track.clientWidth

        if (direction === 'left') {
          if (track.scrollLeft <= 0) {
            track.scrollTo({ left: maxScroll, behavior: 'smooth' })
          } else {
            track.scrollBy({ left: -amount, behavior: 'smooth' })
          }
        }

        if (direction === 'right') {
          if (track.scrollLeft >= maxScroll - 5) {
            track.scrollTo({ left: 0, behavior: 'smooth' })
          } else {
            track.scrollBy({ left: amount, behavior: 'smooth' })
          }
        }
      }

      /* Eventos */
      if (btnLeft) {
        btnLeft.addEventListener('click', (e) => {
          e.preventDefault()
          doScroll('left')
        })
      }

      if (btnRight) {
        btnRight.addEventListener('click', (e) => {
          e.preventDefault()
          doScroll('right')
        })
      }

      /* Atualização de limites */
      const updateEdgeState = () => {
        const maxScroll = track.scrollWidth - track.clientWidth
        if (btnLeft) btnLeft.classList.toggle('disabled', track.scrollLeft <= 5)
        if (btnRight) btnRight.classList.toggle('disabled', track.scrollLeft >= maxScroll - 5)
      }

      track.addEventListener('scroll', () => {
        if (track.__raf) cancelAnimationFrame(track.__raf)
        track.__raf = requestAnimationFrame(() => {
          updateEdgeState()
        })
      })

      updateEdgeState()

      const obs = new MutationObserver(() => updateEdgeState())
      obs.observe(track, { childList: true, subtree: true })
    })
  })
}

/* ----- MOUNT ----- */
onMounted(async () => {
  loadContinue()

  await Promise.all([fetchCrime(), fetchDocs(), fetchPopular(), fetchActors(), fetchDirectors()])

  defineHero()
  startHeroCarousel()

  attachCarouselFallback()
})
</script>

<template>
  <main class="app-main">
    <!-- HERO DINÂMICO -->
    <section
      v-if="hero"
      class="cr-hero fade-hero"
      :style="{
        backgroundImage: hero.backdrop_path
          ? `url(https://image.tmdb.org/t/p/original${hero.backdrop_path})`
          : 'none',
      }"
    >
      <div class="cr-hero-layer-right"></div>
      <div class="cr-hero-layer-bottom"></div>

      <div class="cr-hero-content">
        <div class="cr-hero-badge">Destaque do gênero</div>

        <h1 class="cr-hero-title">{{ hero.title || hero.name }}</h1>

        <p class="cr-hero-desc" v-if="hero.overview">{{ hero.overview }}</p>

        <div class="cr-hero-infos">
          <span v-if="hero.release_date">{{ hero.release_date.slice(0, 4) }}</span>
          <span v-if="hero.vote_average">★ {{ hero.vote_average.toFixed(1) }}</span>
          <span v-if="hero.genre_ids">{{ hero.genre_ids.length }} gêneros</span>
        </div>

        <div class="cr-hero-buttons">
          <button class="cr-btn cr-btn-play" @click="openDetails(hero.id)">▶ Assistir</button>
          <button class="cr-btn cr-btn-list" @click="markContinue(hero)">＋ Minha Lista</button>
          <button class="cr-btn cr-btn-info" @click="openDetails(hero.id)">ℹ Mais Info</button>
        </div>
      </div>

      <!-- SETAS DO HERO — AGORA POSICIONADAS CORRETAMENTE -->
      <button class="hero-btn left" @click="heroPrev">‹</button>
      <button class="hero-btn right" @click="heroNext">›</button>
    </section>

    <!-- ATORES POPULARES -->
    <section class="carousel-section" v-if="actorsList.length">
      <h2 class="carousel-title">Atores Populares</h2>

      <button class="carousel-btn left" @click="scroll(refActors, 'left')">‹</button>

      <div class="carousel-track" ref="refActors">
        <div v-for="p in actorsList" :key="p.id" class="carousel-card">
          <img :src="`https://image.tmdb.org/t/p/w300${p.profile_path}`" :alt="p.name" />
          <div class="card-title">{{ p.name }}</div>
          <span style="color: #bbb; font-size: 0.8rem">Ator</span>
        </div>
      </div>

      <button class="carousel-btn right" @click="scroll(refActors, 'right')">›</button>
    </section>

    <!-- DIRETORES POPULARES -->
    <section class="carousel-section" v-if="directorsList.length">
      <h2 class="carousel-title">Diretores Populares</h2>

      <button class="carousel-btn left" @click="scroll(refDirectors, 'left')">‹</button>

      <div class="carousel-track" ref="refDirectors">
        <div v-for="p in directorsList" :key="p.id" class="carousel-card">
          <img :src="`https://image.tmdb.org/t/p/w300${p.profile_path}`" :alt="p.name" />
          <div class="card-title">{{ p.name }}</div>
          <span style="color: #bbb; font-size: 0.8rem">Diretor</span>
        </div>
      </div>

      <button class="carousel-btn right" @click="scroll(refDirectors, 'right')">›</button>
    </section>

    <!-- CONTINUAR ASSISTINDO -->
    <section v-if="continueWatching.length" class="carousel-section">
      <h2 class="carousel-title">Continuar assistindo</h2>

      <button class="carousel-btn left" @click="scroll(refContinue, 'left')">‹</button>

      <div class="carousel-track" ref="refContinue">
        <div v-for="m in continueWatching" :key="m.id" class="carousel-card">
          <img
            :src="`https://image.tmdb.org/t/p/w300${m.poster_path}`"
            :alt="m.title"
            @click="openDetails(m.id)"
          />
          <div class="card-title">{{ m.title }}</div>
          <button class="genre-item" @click="removeContinue(m.id)">Remover</button>
        </div>
      </div>

      <button class="carousel-btn right" @click="scroll(refContinue, 'right')">›</button>
    </section>

    <!-- CRIME -->
    <section class="carousel-section">
      <h2 class="carousel-title">Filmes — Crime</h2>

      <button class="carousel-btn left" @click="scroll(refCrime, 'left')">‹</button>

      <div class="carousel-track" ref="refCrime">
        <div v-for="m in crimeList" :key="m.id" class="carousel-card">
          <img
            :src="`https://image.tmdb.org/t/p/w500${m.poster_path}`"
            :alt="m.title"
            @click="openDetails(m.id)"
          />
          <div class="card-title">{{ m.title }}</div>
        </div>
      </div>

      <button class="carousel-btn right" @click="scroll(refCrime, 'right')">›</button>
    </section>

    <!-- DOCUMENTÁRIOS -->
    <section class="carousel-section">
      <h2 class="carousel-title">Documentários</h2>

      <button class="carousel-btn left" @click="scroll(refDoc, 'left')">‹</button>

      <div class="carousel-track" ref="refDoc">
        <div v-for="m in docList" :key="m.id" class="carousel-card">
          <img
            :src="`https://image.tmdb.org/t/p/w500${m.poster_path}`"
            :alt="m.title"
            @click="openDetails(m.id)"
          />
          <div class="card-title">{{ m.title }}</div>
        </div>
      </div>

      <button class="carousel-btn right" @click="scroll(refDoc, 'right')">›</button>
    </section>

    <!-- POPULARES -->
    <section class="carousel-section">
      <h2 class="carousel-title">Populares — Crime & Documentário</h2>

      <button class="carousel-btn left" @click="scroll(refPopular, 'left')">‹</button>

      <div class="carousel-track" ref="refPopular">
        <div v-for="m in popularList" :key="m.id" class="carousel-card">
          <img
            :src="`https://image.tmdb.org/t/p/w500${m.poster_path}`"
            :alt="m.title"
            @click="openDetails(m.id)"
          />
          <div class="card-title">{{ m.title }}</div>
        </div>
      </div>

      <button class="carousel-btn right" @click="scroll(refPopular, 'right')">›</button>
    </section>
  </main>
</template>

<style scoped>
/* ================= HERO ================= */
.hero {
  margin-top: 0 !important;
  padding-top: 0 !important;
}

.cr-hero {
  position: relative;
  height: 70vh;
  min-height: 500px;
  width: 100%;
  background-size: cover;
  background-position: center;
  overflow: hidden;
  border-bottom: 2px solid var(--cr-orange);
}

.cr-hero-layer-right {
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, black 0%, rgba(0, 0, 0, 0.7) 60%, transparent 100%);
}

.cr-hero-layer-bottom {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, black 20%, transparent 100%);
}

.cr-hero-content {
  position: relative;
  height: 100%;
  padding: 1.2rem 2rem;
  max-width: 800px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.8rem;
  z-index: 2;
}

.cr-hero {
  position: relative;
}

/* BADGE */
.cr-hero-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 28px;
  background: rgba(255, 123, 0, 0.18);
  border: 2px solid var(--cr-orange);
  color: var(--cr-orange);
  font-size: 1.1rem;
  font-weight: 700;
  letter-spacing: 0.8px;
  border-radius: 50px;
  backdrop-filter: blur(6px);
  width: fit-content;
  margin: 0 0 1rem 0;
}

.cr-hero-title {
  font-size: 3rem;
  font-weight: 800;
  color: white;
  margin: 0;
  text-shadow: 0px 4px 20px rgba(0, 0, 0, 0.8);
}

.cr-hero-desc {
  color: #ddd;
  font-size: 1.1rem;
  max-width: 600px;
  margin: 0;
  line-height: 1.5;
}

.cr-hero-infos {
  display: flex;
  gap: 10px;
  color: #bbb;
}

.cr-hero-buttons {
  display: flex;
  gap: 12px;
}

.cr-btn {
  padding: 10px 18px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 700;
  transition: 0.2s;
  font-size: 1rem;
}

.cr-btn-play {
  background: var(--cr-orange);
  color: #000;
}

.cr-btn-play:hover {
  background: var(--cr-orange-bright);
}

.cr-btn-list {
  background: transparent;
  border: 2px solid #fff;
  color: #fff;
}

.cr-btn-list:hover {
  background: rgba(255, 255, 255, 0.15);
}

.cr-btn-info {
  background: transparent;
  color: #fff;
}

.cr-btn-info:hover {
  background: rgba(255, 255, 255, 0.15);
}

/* ======= HERO SETAS ======= */
.hero-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 15;
  background: rgba(0, 0, 0, 0.45);
  color: var(--cr-orange);
  font-size: 2rem;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  border: 2px solid var(--cr-orange);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  backdrop-filter: blur(5px);
  transition: 0.25s ease;
}

.hero-btn.left {
  left: 2%;
}

.hero-btn.right {
  right: 2%;
}

.hero-btn:hover {
  background: var(--cr-orange);
  color: #000;
}

.hero-btn.left {
  left: 20px;
}

.cr-hero-content {
  padding-left: 90px;
}

/* ======= HERO RESPONSIVO ======= */
@media (max-width: 900px) {
  .cr-hero-title {
    font-size: 2.4rem;
  }

  .cr-hero-desc {
    font-size: 1rem;
  }
}

@media (max-width: 600px) {
  .cr-hero {
    min-height: 420px;
  }

  .cr-hero-title {
    font-size: 1.9rem;
  }

  .cr-hero-desc {
    font-size: 0.9rem;
  }

  .cr-hero-buttons {
    flex-direction: column;
    width: 70%;
  }
}

/* ================= CARROSSEL ================= */
.carousel-section {
  position: relative;
  overflow: hidden;
  margin-bottom: 2rem;
}

.carousel-track {
  display: flex;
  gap: 12px;
  overflow-x: scroll;
  scroll-behavior: smooth;
  padding: 10px 0;
}

.carousel-title {
  color: #fff;
  margin-bottom: 8px;
  font-size: 1.4rem;
  font-weight: 800;
}

.card-title {
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  text-align: center;
  margin-top: 6px;
}

.carousel-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.carousel-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 100;
  background: rgba(0, 0, 0, 0.55);
  border: 2px solid var(--cr-orange);
  color: var(--cr-orange);
  font-size: 2rem;
  width: 48px;
  height: 70px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
  transition: 0.2s;
}

.carousel-btn:hover {
  background: var(--cr-orange);
  color: #000;
}

.carousel-btn.left {
  left: 0;
}

.carousel-btn.right {
  right: 0;
}

/* Fade automático do HERO */
.fade-hero {
  animation: fadeSwap 1s ease-in-out;
}

@keyframes fadeSwap {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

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

/* ======== ESTILO DOS CARDS DO HOME ======== */

.carousel-card {
  background: #111;
  border-radius: 14px;
  padding: 1rem;
  width: 180px;
  min-width: 180px;
  box-shadow: 0 0 12px rgba(255, 123, 0, 0.25);
  transition: 0.2s ease;
  cursor: pointer;
  text-align: center;
}

.carousel-card:hover {
  transform: scale(1.04);
  box-shadow: 0 0 25px rgba(255, 123, 0, 0.6);
}

.carousel-card img {
  width: 100%;
  border-radius: 10px;
  margin-bottom: 0.8rem;
  transition: 0.2s ease;
}

.carousel-card img:hover {
  transform: scale(1.05);
}

.carousel-card .card-title {
  color: #ff7b00;
  font-weight: 700;
  font-size: 0.95rem;
  margin-top: 0.3rem;
}

/* ======== SETAS — APARECER NO HOVER ======== */

.carousel-section {
  position: relative;
  overflow: visible;
}

.carousel-btn {
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition:
    opacity 0.25s ease,
    transform 0.25s ease,
    visibility 0.25s;
  pointer-events: none;
  /* bloqueia cliques quando invisível */
  z-index: 50;
}

.carousel-section:hover .carousel-btn {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
  pointer-events: auto;
  /* ativa cliques */
}

.carousel-btn.disabled {
  opacity: 0.25;
  pointer-events: none;
}
</style>
