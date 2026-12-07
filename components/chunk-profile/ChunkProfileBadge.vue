<template>
  <span
    class="chunk-prof-badge"
    :class="[`type-${profCd || 'none'}`, `size-${size}`]"
    :title="title"
  >
    {{ profCd || '-' }}
  </span>
</template>

<script setup lang="ts">
import type { ChunkProfCd } from '~/types/chunk-profile'

/**
 * 청킹 프로파일 문자 배지 (T/F/D/S/N).
 * 청킹 프로파일·문서 저장소·문서데이터셋 화면이 같이 쓴다 — 스타일은 _chunk-profile.scss
 */
withDefaults(
  defineProps<{
    /** "" 이면 미배정 */
    profCd: ChunkProfCd | ''
    title?: string
    size?: 'sm' | 'md'
  }>(),
  { title: '', size: 'md' },
)
</script>
