<script setup lang="ts">
// Когда страница создана. По этому времени видно, как работает режим
const createdAt = useState('admin-created', () => new Date().toISOString());
</script>

<template>
  <main>
    <h1>Админка</h1>
    <p>Страница создана: {{ createdAt }}</p>
    <p>ssr: false: в исходном HTML этого текста нет, его рисует браузер.</p>
    <nav>
      <NuxtLink to="/">Главная</NuxtLink> ·
      <NuxtLink to="/blog/first">Блог</NuxtLink> ·
      <NuxtLink to="/admin">Админка</NuxtLink>
    </nav>
  </main>
</template>
