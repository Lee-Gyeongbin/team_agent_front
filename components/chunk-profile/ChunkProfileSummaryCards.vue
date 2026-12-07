<template>
  <div class="card-grid-summary">
    <div class="card-grid-summary-item">
      <div class="card-grid-summary-icon is-blue">
        <UiIcon
          name="layers"
          size="20"
        />
      </div>
      <div class="card-grid-summary-info">
        <span class="card-grid-summary-label">사용 중 프로파일</span>
        <span class="card-grid-summary-value">{{ summary?.activeProfCnt || 0 }}</span>
        <span class="card-grid-summary-sub">판정 순서대로 검사</span>
      </div>
    </div>

    <div class="card-grid-summary-item">
      <div class="card-grid-summary-icon is-green">
        <UiIcon
          name="file-text"
          size="20"
        />
      </div>
      <div class="card-grid-summary-info">
        <span class="card-grid-summary-label">배정된 문서</span>
        <span class="card-grid-summary-value">{{ summary?.assignedDocCnt || 0 }}</span>
        <span class="card-grid-summary-sub">
          미배정 <strong>{{ summary?.unassignedDocCnt || 0 }}</strong
          >건 ·
          <button
            v-if="canEdit && Number(summary?.unassignedDocCnt) > 0"
            type="button"
            class="chunk-profile-link"
            @click="emit('judge')"
          >
            판정 실행
          </button>
          <template v-else>구축 시 기본 프로파일로 처리</template>
        </span>
      </div>
    </div>

    <div class="card-grid-summary-item">
      <div class="card-grid-summary-icon is-purple">
        <UiIcon
          name="hand"
          size="20"
        />
      </div>
      <div class="card-grid-summary-info">
        <span class="card-grid-summary-label">수동 배정</span>
        <span class="card-grid-summary-value">{{ summary?.manualDocCnt || 0 }}</span>
        <span class="card-grid-summary-sub">자동 재판정에서 제외</span>
      </div>
    </div>

    <div class="card-grid-summary-item">
      <div class="card-grid-summary-icon is-orange">
        <UiIcon
          name="database"
          size="20"
        />
      </div>
      <div class="card-grid-summary-info">
        <span class="card-grid-summary-label">전환 전 데이터셋</span>
        <span class="card-grid-summary-value">{{ summary?.legacyDsCnt || 0 }}</span>
        <span class="card-grid-summary-sub">전체 재구축 시 프로파일 방식으로 전환</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiIcon } from '@leechanyong/ispark-ui'
import type { ChunkProfileSummary } from '~/types/chunk-profile'

defineProps<{
  summary: ChunkProfileSummary | null
  /** 판정 실행 권한 (/chunk-profile FUNC) */
  canEdit: boolean
}>()

const emit = defineEmits<{
  /** 미배정 문서 판정 모달 열기 */
  judge: []
}>()
</script>
