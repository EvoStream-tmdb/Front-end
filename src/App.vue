<script setup></script>

<template>
  <header>
    <nav>
      <router-link to="/">Home</router-link>
      <router-link to="/filmes">Filmes</router-link>
      <router-link to="/tv">TV</router-link>
    </nav>
  </header>
  <main>
    <router-view />
  </main>
</template>

<style scoped>
header {
  position: fixed;
  top: 0;
  width: 100%;
  height: 64px;
  background: #000000cc;
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  padding-left: 2rem;
  z-index: 100;
  border-bottom: 1px solid #1a1a1a;
}

header nav {
  display: flex;
  align-items: center;
  gap: 2rem;
}

header nav a {
  color: #ccc;
  font-size: 1.1rem;
  transition: 0.2s;
}

header nav a:hover {
  color: #ff7b00;
  transform: scale(1.05);
}

/* desloca conteúdo */
main {
  margin-top: 64px;
}
</style>
