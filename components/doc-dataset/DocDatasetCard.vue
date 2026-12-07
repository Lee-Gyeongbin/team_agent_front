<template>
  <div
    class="card-grid-card"
    :class="{ 'is-inactive': dataset.useYn !== 'Y' }"
  >
    <!-- 헤더: 이름 + 토글 + kebab -->
    <div class="card-grid-card-header">
      <div class="card-grid-card-title">
        <div class="card-grid-card-name-row">
          <span class="card-grid-card-name">{{ dataset.dsNm }}</span>
          <span
            v-if="isRebuildRequired"
            class="doc-dataset-card-rebuild-required"
          >
            재구축 필요
          </span>
        </div>
        <span class="card-grid-card-sub">{{ dataset.version }} • {{ dataset.modifyDt }} 업데이트</span>
      </div>
      <div class="card-grid-card-actions">
        <!-- 구축중: 뱃지 / 완료: 토글 -->
        <span
          v-if="isBuilding"
          class="doc-dataset-card-badge-building"
        >
          구축중
        </span>
        <UiToggle
          v-else
          :model-value="dataset.useYn === 'Y'"
          @update:model-value="emit('toggle-active', dataset.datasetId, dataset.useYn, dataset.datasetBuildStatusCd)"
        />
        <UiDropdownMenu
          :items="menuItems"
          @select="onMenuSelect"
        >
          <template #trigger>
            <button class="card-grid-card-kebab">
              <i class="icon-more-vertical size-20" />
            </button>
          </template>
        </UiDropdownMenu>
      </div>
    </div>

    <!-- 구축중: 프로그레스바 -->
    <div
      v-if="isBuilding"
      class="doc-dataset-card-build"
    >
      <div class="doc-dataset-card-build-header">
        <span class="doc-dataset-card-build-label">벡터 생성 진행</span>
        <span class="doc-dataset-card-build-percent">{{ progressText }}</span>
      </div>
      <div class="doc-dataset-card-progress">
        <div
          class="doc-dataset-card-progress-bar"
          :style="{ width: `${buildProgress}%` }"
        />
      </div>
      <span class="doc-dataset-card-build-detail">{{ buildMessageText }}</span>
    </div>

    <!-- 완료: 통계 3칸 -->
    <div
      v-else
      class="doc-dataset-card-stats"
    >
      <div class="doc-dataset-card-stat">
        <span class="doc-dataset-card-stat-label">청크 수</span>
        <span class="doc-dataset-card-stat-value">{{ dataset.chunkCnt.toLocaleString() }}</span>
      </div>
      <div class="doc-dataset-card-stat">
        <span class="doc-dataset-card-stat-label">문서/URL</span>
        <span class="doc-dataset-card-stat-value">{{ dataset.docCnt }} / {{ dataset.urlCnt }}</span>
      </div>
      <div class="doc-dataset-card-stat">
        <span class="doc-dataset-card-stat-label">검색 품질</span>
        <span class="doc-dataset-card-stat-value">{{ dataset.srchQual }}%</span>
      </div>
    </div>

    <!-- 메타 정보 -->
    <div class="card-grid-card-meta">
      <div class="card-grid-card-meta-row">
        <span class="card-grid-card-meta-item">
          임베딩 <strong>{{ dataset.embedModelNm }}</strong>
        </span>
        <span class="card-grid-card-meta-item">
          벡터DB <strong>{{ dataset.vectorDbNm }}</strong>
        </span>
      </div>
      <!-- 청킹 — 프로파일 방식('Y') / 전환 전(기존 청킹 설정) -->
      <div
        v-if="dataset.chunkProfUseYn === 'Y'"
        class="card-grid-card-meta-row"
      >
        <span class="card-grid-card-meta-item"> 청킹 <strong>문서 구조별 프로파일</strong> </span>
        <NuxtLink
          v-if="canReadChunkProfile"
          :to="CHUNK_PROFILE_MENU_PATH"
          class="doc-dataset-card-chunk-link"
        >
          정책 보기
        </NuxtLink>
      </div>
      <template v-else>
        <div class="card-grid-card-meta-row">
          <span class="card-grid-card-meta-item">
            청킹 <strong>{{ dataset.chunkSize }} 토큰 / {{ dataset.chunkOverlap }} 오버랩</strong>
          </span>
          <span class="card-grid-card-meta-item">
            <strong>{{ dataset.chunkAlgoNm }}</strong>
          </span>
          <UiBadge
            variant="warning"
            size="sm"
          >
            전환 전
          </UiBadge>
        </div>
        <span class="doc-dataset-card-chunk-hint">전체 재구축 시 프로파일로 전환</span>
      </template>
    </div>

    <!-- 하단 버튼 -->
    <div class="card-grid-card-footer">
      <template v-if="isBuilding">
        <UiButton
          variant="line-secondary"
          size="sm"
          class="card-grid-card-btn-fixed doc-dataset-card-btn-stop"
          @click="emit('stop-build', dataset.datasetId)"
        >
          구축 중지
        </UiButton>
      </template>
      <template v-else>
        <UiButton
          variant="primary-line"
          size="sm"
          @click="emit('test', dataset.datasetId)"
        >
          <template #icon-left>
            <i class="icon-ai-stars size-12" />
          </template>
          테스트
        </UiButton>
        <UiButton
          variant="line-secondary"
          size="sm"
          @click="emit('history', dataset.datasetId)"
        >
          <template #icon-left>
            <i class="icon-time size-12" />
          </template>
          변경이력
        </UiButton>
        <UiButton
          variant="line-secondary"
          size="sm"
          @click="emit('edit', dataset)"
        >
          <template #icon-left>
            <i class="icon-edit size-12" />
          </template>
          수정
        </UiButton>
        <UiButton
          variant="line-secondary"
          size="sm"
          @click="emit('delete', dataset.datasetId)"
        >
          <template #icon-left>
            <i class="icon-trashcan size-12" />
          </template>
          삭제
        </UiButton>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiBadge, UiToggle } from '@leechanyong/ispark-ui'
import { computed } from 'vue'
import { usePermission } from '~/composables/com/usePermission'
import { CHUNK_PROFILE_MENU_PATH } from '~/types/chunk-profile'
import type { DocDataset } from '~/types/doc-dataset'

const props = defineProps<{
  dataset: DocDataset
  buildProgress?: number
  buildMessage?: string
}>()

const emit = defineEmits<{
  'toggle-active': [id: string, useYn: string, datasetBuildStatusCd: string]
  test: [id: string]
  history: [id: string]
  edit: [dataset: DocDataset]
  delete: [id: string]
  'stop-build': [id: string]
}>()

const { canRead } = usePermission()
// 청킹 프로파일 메뉴 조회 권한이 있을 때만 정책 링크 노출
const canReadChunkProfile = computed(() => canRead(CHUNK_PROFILE_MENU_PATH))

const menuItems = [
  { value: 'edit', label: '수정', icon: 'icon-edit' },
  { value: 'delete', label: '삭제', icon: 'icon-trashcan', color: 'danger' as const },
]

const onMenuSelect = (key: string) => {
  if (key === 'edit') emit('edit', props.dataset)
  if (key === 'delete') emit('delete', props.dataset.datasetId)
}

const isBuilding = computed(() => ['BUILDING', '002'].includes(props.dataset.datasetBuildStatusCd))
const isRebuildRequired = computed(() => props.dataset.datasetBuildStatusCd === '005')

const buildProgress = computed(() => {
  const progress = Number(props.buildProgress)
  if (!Number.isFinite(progress)) return 0
  return Math.min(100, Math.max(0, progress))
})

const progressText = computed(() => `${buildProgress.value}%`)
const buildMessageText = computed(() => props.buildMessage || '벡터 생성 작업이 진행 중입니다.')
</script>
