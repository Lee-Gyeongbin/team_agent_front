<template>
  <!-- UiDrawer #header 슬롯용 — 제목 (오른쪽 전체화면·너비·닫기 버튼은 드로어가 그대로 그린다) -->
  <h3 class="ui-drawer-title">{{ title }}</h3>
</template>

<script setup lang="ts">
interface Props {
  title: string
}

defineProps<Props>()
</script>

<style lang="scss" scoped>
// 드로어 제목 — 본문의 글 제목(18px)보다 크게
.ui-drawer-title {
  font-size: 1.375rem; // 22px
  font-weight: $font-weight-bold;
}
</style>
