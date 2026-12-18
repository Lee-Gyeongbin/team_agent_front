<template>
  <div
    class="com-list-header"
    :class="{ 'is-scrolled': isScrolled }"
  >
    <div class="com-list-header-left">
      <h2 class="com-list-title">문서데이터셋</h2>
      <p class="com-list-desc">
        RAG 검색에 쓰는 문서 데이터셋을 구축하고 사용 여부를 관리합니다. ·
        <span class="count-active">사용 {{ activeCount }}</span> / 전체 {{ totalCount }} · 총 벡터
        {{ formatNumber(summary.totalVectorCount) }} · 평균 검색 품질 {{ summary.avgSearchQuality }}%
      </p>
    </div>
    <UiButton
      variant="primary"
      @click="$emit('add')"
    >
      <template #icon-left>
        <UiIcon
          name="plus"
          size="16"
        />
      </template>
      새 데이터셋 생성
    </UiButton>
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiIcon } from '@leechanyong/ispark-ui'
import type { DocDatasetSummary } from '~/types/doc-dataset'

const isScrolled = inject('isScrolled', ref(false))

interface Props {
  activeCount: number
  totalCount: number
  summary: DocDatasetSummary
}

defineProps<Props>()
defineEmits<{
  add: []
}>()

// 백엔드가 숫자 또는 문자열로 줄 수 있어 숫자일 때만 천 단위 구분
const formatNumber = (val: number | string) => {
  const num = Number(val)
  return Number.isFinite(num) ? num.toLocaleString() : val
}
</script>
