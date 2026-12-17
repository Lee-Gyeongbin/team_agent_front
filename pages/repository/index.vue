<template>
  <div class="repository-index">
    <!-- 탭 -->
    <UiTab
      v-model="activeRepositoryTab"
      :tabs="tabItems"
    />

    <!-- 메인: 탭별 컨텐츠 연결 (v-show로 DOM 유지 — 탭 전환 시 깜박임 방지) -->
    <div class="repository-main wide-center">
      <RepositoryFilePage v-show="activeRepositoryTab === 'file'" />
      <RepositoryUrlPage v-show="activeRepositoryTab === 'url'" />
    </div>
    <UiLoading
      v-if="isLoading"
      overlay
      text="불러오는 중..."
    />
  </div>
</template>

<script setup lang="ts">
import { UiLoading } from '@leechanyong/ispark-ui'
import RepositoryFilePage from '~/components/repository/RepositoryFilePage.vue'
import { useRepositoryStore } from '~/composables/repository/useRepositoryStore'
const { isLoading, activeRepositoryTab, fileChunkProfFilter } = useRepositoryStore()
definePageMeta({ layout: 'default' })

// 청킹 프로파일 화면의 문서 수 링크(/repository?chunkProfId=...)로 들어오면 그 프로파일 칩을 선택한 채로 조회한다.
// 파일 목록 첫 조회는 하위 RepositoryFilePage 의 onMounted(카테고리 조회 후)에서 일어나므로,
// 그보다 먼저 실행되는 페이지 setup 시점에 필터를 맞춘다. 쿼리가 없으면 전체로 초기화(스토어 상태가 화면 이동 뒤에도 남기 때문).
const route = useRoute()
const queryChunkProfId = String(route.query.chunkProfId ?? '').trim()
fileChunkProfFilter.value = queryChunkProfId
if (queryChunkProfId) activeRepositoryTab.value = 'file'

const tabItems = [
  { label: '파일 관리', value: 'file' },
  { label: 'URL 관리', value: 'url' },
]
</script>
