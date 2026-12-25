<script setup lang="ts">
const route = useRoute();
// Когда страница создана. По этому времени видно, как работает режим
const createdAt = useState('blog-created', () => new Date().toISOString());
</script>

<template>
  <main>
    <h1>Статья {{ route.params.slug }}</h1>
    <p>Страница создана: {{ createdAt }}</p>
    <p>swr: время обновляется не чаще раза в минуту.</p>
    <nav>
      <NuxtLink to="/">Главная</NuxtLink> ·
      <NuxtLink to="/blog/first">Блог</NuxtLink> ·
      <NuxtLink to="/admin">Админка</NuxtLink>
    </nav>
  </main>
</template>
