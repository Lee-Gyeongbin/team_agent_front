<template>
  <div class="card-grid-page chunk-profile-page wide-center">
    <!-- 페이지 헤더 -->
    <div class="card-grid-page-header">
      <div>
        <p class="card-grid-page-title">청킹 프로파일</p>
        <p class="chunk-profile-lead">
          문서 구조를 측정해 청킹 프로파일을 자동 배정합니다. 판정 규칙은 고정이며, 청크 크기만 조정할 수 있습니다.
        </p>
      </div>
      <UiButton
        variant="ghost"
        size="md"
        @click="handleSelectAll"
      >
        <template #icon-left>
          <UiIcon
            name="refresh-cw"
            size="16"
          />
        </template>
        새로고침
      </UiButton>
    </div>

    <!-- 로딩 -->
    <UiLoading
      v-if="isLoading"
      overlay
      text="청킹 프로파일을 불러오는 중..."
    />

    <!-- 에러 -->
    <UiEmpty
      v-else-if="hasError"
      icon="icon-search"
      title="청킹 프로파일을 불러오지 못했습니다."
    >
      <UiButton
        variant="outline"
        size="sm"
        @click="handleSelectAll"
      >
        다시 시도
      </UiButton>
    </UiEmpty>

    <template v-else>
      <!-- 요약 통계 -->
      <ChunkProfileSummaryCards
        :summary="summary"
        :can-edit="canEdit"
        @judge="openJudgeModal"
      />

      <!-- 판정 규칙 및 청킹 설정 -->
      <ChunkProfileTable
        v-model:ordered-profiles="orderedProfiles"
        :default-profile="defaultProfile"
        :reindex-needed-profiles="reindexNeededProfiles"
        :can-edit="canEdit"
        @order-end="handleSaveOrder"
        @toggle-use="handleToggleUse"
        @edit="openEditModal"
        @reindex="openReindexModal"
      />

      <p class="chunk-profile-foot">
        문서 수는 업로드할 때 프로파일러가 측정한 구조 지표로 자동 배정된 결과입니다. 개별 문서의 배정은
        <NuxtLink to="/repository">컨텐츠저장소</NuxtLink>에서 바꿀 수 있고, 수동 배정된 문서는 정책이 바뀌어도
        재배정되지 않습니다. PDF 외 형식은 아직 측정하지 않고 기본 프로파일로 처리합니다.
      </p>
    </template>

    <!-- 편집 모달 -->
    <ChunkProfileEditModal
      v-if="isEditModalOpen"
      :is-open="isEditModalOpen"
      :profile="editTarget"
      :can-edit="canEdit"
      @close="isEditModalOpen = false"
      @save="onSaveEdit"
    />

    <!-- 재색인 대상 모달 -->
    <ChunkProfileReindexModal
      :is-open="isReindexModalOpen"
      :impact="reindexImpact"
      :profiles="reindexNeededProfiles"
      :can-edit="canEdit"
      @close="isReindexModalOpen = false"
      @request="onRequestReindex"
    />

    <!-- 미배정 문서 판정 모달 -->
    <ChunkProfileJudgeModal
      :is-open="isJudgeModalOpen"
      :docs="judgeDocs"
      :is-judging="isJudging"
      :has-judged="hasJudged"
      :remain-cnt="judgeRemainCnt"
      @close="closeJudgeModal"
      @run="handleRunDocProfile"
    />
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiEmpty, UiIcon, UiLoading } from '@leechanyong/ispark-ui'
import ChunkProfileSummaryCards from '~/components/chunk-profile/ChunkProfileSummaryCards.vue'
import ChunkProfileTable from '~/components/chunk-profile/ChunkProfileTable.vue'
import ChunkProfileEditModal from '~/components/chunk-profile/ChunkProfileEditModal.vue'
import ChunkProfileReindexModal from '~/components/chunk-profile/ChunkProfileReindexModal.vue'
import ChunkProfileJudgeModal from '~/components/chunk-profile/ChunkProfileJudgeModal.vue'
import { useChunkProfileStore } from '~/composables/chunk-profile/useChunkProfileStore'
import { usePermission } from '~/composables/com/usePermission'
import type { ChunkProfileSavePayload } from '~/types/chunk-profile'
import { CHUNK_PROFILE_MENU_PATH } from '~/types/chunk-profile'

const {
  isLoading,
  hasError,
  summary,
  orderedProfiles,
  defaultProfile,
  reindexNeededProfiles,
  isEditModalOpen,
  editTarget,
  isReindexModalOpen,
  reindexImpact,
  handleSelectAll,
  handleSaveOrder,
  handleToggleUse,
  handleSaveProfile,
  openEditModal,
  openReindexModal,
  handleRequestReindex,
  isJudgeModalOpen,
  judgeDocs,
  isJudging,
  hasJudged,
  judgeRemainCnt,
  openJudgeModal,
  handleRunDocProfile,
  closeJudgeModal,
} = useChunkProfileStore()

/** 정책 변경 권한 — 서버도 같은 권한으로 막는다. 화면은 버튼·드래그 표시만 제어 */
const { canFunc } = usePermission()
const canEdit = computed(() => canFunc(CHUNK_PROFILE_MENU_PATH))

const onSaveEdit = async (payload: ChunkProfileSavePayload) => {
  if (await handleSaveProfile(payload)) isEditModalOpen.value = false
}

const onRequestReindex = async (goDataset: boolean) => {
  if (!(await handleRequestReindex())) return
  isReindexModalOpen.value = false
  if (goDataset) navigateTo('/doc-dataset')
}

onMounted(() => {
  isLoading.value = true
  handleSelectAll()
})
</script>
