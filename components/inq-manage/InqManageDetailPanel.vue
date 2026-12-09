<template>
  <UiDrawer
    :open="isOpen"
    title="문의 상세"
    position="right"
    width="65vw"
    persist-key="inq-manage-detail"
    :confirm-before-close="false"
    @update:open="(v) => !v && $emit('close')"
  >
    <template #header>
      <DetailDrawerHeader
        title="문의 상세"
      />
    </template>
    <div
      v-if="inq"
      ref="panelBody"
      class="notice-detail-panel inq-manage-detail-panel"
    >
      <InqDetailContent
        :inq="inq"
        :files="files"
        :status-flag="statusFlag"
        :fetch-preview="fetchPreview"
        @download-file="(file) => $emit('download-file', file)"
      />

      <div
        v-if="hasFunc"
        class="inq-status-row"
      >
        <label class="url-reg-label">처리상태</label>
        <!-- 고른 처리상태는 하단 저장 버튼으로 저장한다 -->
        <UiSelect
          :model-value="statusDraft"
          :options="statusOptions"
          :disabled="isSaving || !canSaveStatus"
          :placeholder="inq.statusNm"
          size="md"
          @update:model-value="(v) => $emit('update:statusDraft', String(v ?? ''))"
        />
      </div>

      <InqAnswerList
        :answers="answers"
        :composer="composer"
        :answer-draft="isDraftHidden ? null : answerDraft"
        :can-manage="hasFunc"
        :saving="isSaving"
        :mention-path="mentionPath"
        @update:composer-text="(value) => $emit('update:composerText', value)"
        @update:answer-draft="(value) => $emit('update:answerDraft', value)"
      />
    </div>

    <template
      v-if="inq && hasFunc"
      #footer
    >
      <!-- 버튼 순서는 다른 화면과 같이 주 액션(저장)이 맨 오른쪽 — 평소: 삭제 → 수정 (처리상태 변경·새 답변 시 저장 추가) / 답변 수정 중: 취소 → 저장 -->
      <div class="modal-side-footer">
        <UiButton
          v-if="!composer"
          variant="danger-line"
          size="md"
          @click="$emit('delete')"
        >
          삭제
        </UiButton>
        <!-- 답변 수정 중 — 수정한 답변을 취소·저장한다 -->
        <template v-if="composer">
          <UiButton
            variant="outline"
            size="md"
            :disabled="isSaving"
            @click="$emit('cancel-composer')"
          >
            취소
          </UiButton>
          <UiButton
            variant="primary"
            size="md"
            :disabled="isSaving || !composer.text.trim()"
            @click="$emit('save-composer')"
          >
            저장
          </UiButton>
        </template>
        <template v-else>
          <!-- 관리자 답변 수정 — 답변이 여러 개면 가장 최근 답변을 고친다 -->
          <UiButton
            v-if="editTarget"
            variant="outline"
            size="md"
            :disabled="isSaving"
            @click="$emit('start-edit', editTarget)"
          >
            수정
          </UiButton>
          <!-- 답변 등록창의 관리자 답변(없으면 고른 처리상태)을 저장한다 — 답변완료 문의는 등록칸이 없어 처리상태만 저장한다 -->
          <!-- 답변이 이미 있으면 평소엔 삭제 · 수정만 두고, 처리상태를 바꿨을 때만 저장을 보인다 -->
          <UiButton
            v-if="!editTarget || (statusDraft && statusDraft !== inq.statusCd)"
            variant="primary"
            size="md"
            :disabled="isSaving || (!answerDraft.trim() && !statusDraft)"
            @click="$emit('save')"
          >
            저장
          </UiButton>
        </template>
      </div>
    </template>
  </UiDrawer>
</template>

<script setup lang="ts">
import { UiButton, UiDrawer, UiSelect } from '@leechanyong/ispark-ui'
import type { InqAnsr, InqComposer, InqFile, InqFilePreviewResponse, InqItem, InqManageSaveField } from '~/types/inq'
import InqAnswerList from '~/components/inq/InqAnswerList.vue'
import InqDetailContent from '~/components/inq/InqDetailContent.vue'
import DetailDrawerHeader from '~/components/common/DetailDrawerHeader.vue'

const props = defineProps<{
  isOpen: boolean
  inq: InqItem | null
  files: InqFile[]
  answers: InqAnsr[]
  /** 답변 수정 중인 입력 상태 */
  composer: InqComposer | null
  /** 새 관리자 답변 입력값 (답변 등록창) */
  answerDraft: string
  /** 답변·처리상태 저장 중 */
  isSaving: boolean
  /** 현재 문의 처리상태의 배지 구분값 — 배지 색 */
  statusFlag: string | null
  statusDraft: string
  canSaveStatus: boolean
  statusOptions: { label: string; value: string }[]
  /** 메뉴 기능 권한 — 상태 변경·답변·삭제 */
  hasFunc: boolean
  /** 첨부파일 미리보기 URL 발급 */
  fetchPreview: (inqFileId: string) => Promise<InqFilePreviewResponse>
}>()

/** 답변 등록칸 숨김 — 답변완료 문의, 또는 답변이 이미 있는 문의(답변완료 → 접수로 되돌린 경우)는 기존 답변을 수정한다 */
const isDraftHidden = computed(() => props.statusFlag === 'DONE' || props.answers.length > 0)
/** 하단 수정 버튼으로 고칠 관리자 답변 — 가장 최근 답변 */
const editTarget = computed(() => props.answers.at(-1) ?? null)

const mentionPath = computed(() =>
  props.inq ? `/inq/manage/mention/users.do?inqId=${encodeURIComponent(props.inq.inqId)}` : '',
)

defineEmits<{
  close: []
  delete: []
  'download-file': [file: InqFile]
  'update:statusDraft': [value: string]
  'update:answerDraft': [value: string]
  save: []
  'start-edit': [a: InqAnsr]
  'update:composerText': [value: string]
  'save-composer': []
  'cancel-composer': []
}>()

/** 저장 확인에 걸린 칸(답변 등록칸 / 처리상태)으로 스크롤 이동 + 포커스 */
const panelBody = ref<HTMLElement | null>(null)
const FOCUS_SELECTORS: Record<InqManageSaveField, string> = {
  answer: '.inq-answer-editor textarea',
  status: '.inq-status-row button, .inq-status-row [role="combobox"]',
}
const focusField = (field: InqManageSaveField) => {
  const el = panelBody.value?.querySelector<HTMLElement>(FOCUS_SELECTORS[field])
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.focus()
}
defineExpose({ focusField })

// 열릴 때마다 1/2 너비를 기본 선택 (헤더의 가운데 버튼이 선택된 상태)
watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    try {
      localStorage.setItem('ui-drawer-preset:inq-manage-detail', 'half')
    } catch {
      // 저장소 차단 시 기본 너비로 열린다
    }
  },
  { flush: 'sync' },
)
</script>
