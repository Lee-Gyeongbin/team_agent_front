<template>
  <UiDrawer
    :open="isOpen"
    title="문의 상세"
    position="right"
    width="65vw"
    persist-key="inq-detail"
    :confirm-before-close="false"
    @update:open="(v) => !v && $emit('close')"
  >
    <template #header>
      <DetailDrawerHeader
        title="문의 상세"
        :show-nav="Boolean(inq)"
        :has-prev="hasPrev"
        :has-next="hasNext"
        @move="(step) => $emit('move', step)"
      />
    </template>
    <div
      v-if="inq"
      class="notice-detail-panel inq-detail-panel"
    >
      <InqDetailContent
        :inq="inq"
        :files="files"
        :status-flag="statusFlag"
        :is-masked="isMasked"
        :fetch-preview="fetchPreview"
        @download-file="(file) => $emit('download-file', file)"
      />

      <!-- 관리자 답변 박스는 항상 그리고, 답변 내용은 답변완료일 때만 보여준다 (답변완료 → 접수로 되돌리면 빈 상태) -->
      <InqAnswerList
        v-if="!isMasked"
        :answers="statusFlag === 'DONE' ? answers : []"
      />
    </div>

    <template
      v-if="inq && canEdit"
      #footer
    >
      <div class="modal-side-footer">
        <UiButton
          variant="line-secondary"
          size="md"
          @click="$emit('edit')"
        >
          수정
        </UiButton>
        <UiButton
          variant="danger-line"
          size="md"
          @click="$emit('delete')"
        >
          삭제
        </UiButton>
      </div>
    </template>
  </UiDrawer>
</template>

<script setup lang="ts">
import { UiButton, UiDrawer } from '@leechanyong/ispark-ui'
import type { InqAnsr, InqFile, InqFilePreviewResponse, InqItem } from '~/types/inq'
import InqAnswerList from '~/components/inq/InqAnswerList.vue'
import InqDetailContent from '~/components/inq/InqDetailContent.vue'
import DetailDrawerHeader from '~/components/common/DetailDrawerHeader.vue'

const props = defineProps<{
  isOpen: boolean
  inq: InqItem | null
  files: InqFile[]
  answers: InqAnsr[]
  /** 현재 문의 처리상태의 배지 구분값 — 배지 색 */
  statusFlag: string | null
  /** 비밀글이라 본문을 볼 수 없는 상태 */
  isMasked: boolean
  /** 본인 글 수정·삭제 가능 여부 */
  canEdit: boolean
  /** 첨부파일 미리보기 URL 발급 */
  fetchPreview: (inqFileId: string) => Promise<InqFilePreviewResponse>
  /** 목록에서 위(이전글)·아래(다음글) 글이 있는지 */
  hasPrev: boolean
  hasNext: boolean
}>()

defineEmits<{
  close: []
  move: [step: -1 | 1]
  edit: []
  delete: []
  'download-file': [file: InqFile]
}>()

// 열릴 때마다 1/2 너비를 기본 선택 (헤더의 가운데 버튼이 선택된 상태)
watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    try {
      localStorage.setItem('ui-drawer-preset:inq-detail', 'half')
    } catch {
      // 저장소 차단 시 기본 너비로 열린다
    }
  },
  { flush: 'sync' },
)
</script>
