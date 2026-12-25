<script setup lang="ts">
const { appTitle } = useRuntimeConfig().public;
useSeoMeta({ title: appTitle });

// Когда страница создана. По этому времени видно, как работает режим
const createdAt = useState('home-created', () => new Date().toISOString());
</script>

<template>
  <main>
    <h1>{{ appTitle }}</h1>
    <p>Страница создана: {{ createdAt }}</p>
    <p>prerender: время одно и то же до следующей сборки.</p>
    <nav>
      <NuxtLink to="/">Главная</NuxtLink> ·
      <NuxtLink to="/blog/first">Блог</NuxtLink> ·
      <NuxtLink to="/admin">Админка</NuxtLink>
    </nav>
  </main>
</template>
