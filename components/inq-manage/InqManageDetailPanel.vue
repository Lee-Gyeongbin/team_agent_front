<template>
  <UiDrawer
    :open="isOpen"
    :title="inq?.title ?? ''"
    position="right"
    width="65vw"
    persist-key="inq-manage-detail"
    :confirm-before-close="false"
    @update:open="(v) => !v && $emit('close')"
  >
    <!-- 답변·댓글이 2개 이하면 본문 높이 제한 없이 전체 표시 -->
    <div
      v-if="inq"
      class="notice-detail-panel inq-manage-detail-panel"
      :class="{ 'is-body-full': answers.length <= 2 }"
    >
      <InqDetailContent
        :inq="inq"
        :files="files"
        :status-flag="statusFlag"
        :fetch-preview="fetchPreview"
        @download-file="(file) => $emit('download-file', file)"
      />

      <!-- 처리상태 · 관리자 답변 · 댓글 (구분선 아래) -->
      <div class="inq-thread-wrap">
        <div
          v-if="canSaveStatus"
          class="inq-status-row"
        >
          <label class="url-reg-label">처리상태</label>
          <UiSelect
            :model-value="statusDraft"
            :options="statusOptions"
            :disabled="isSavingStatus"
            :placeholder="`${inq.statusNm} (현재)`"
            size="md"
            @update:model-value="(v) => $emit('update:statusDraft', String(v ?? ''))"
          />
          <UiButton
            variant="outline"
            size="md"
            :disabled="!statusDraft || isSavingStatus"
            @click="$emit('save-status')"
          >
            상태 저장
          </UiButton>
        </div>

        <InqAnswerList
          :target-comment-id="isOpen ? targetCommentId : undefined"
          :mention-path="mentionPath"
          :answers="answers"
          :composer="composer?.mode === 'edit' ? composer : null"
          :reply-target-id="replyTarget?.ansrId ?? ''"
          :max-depth="maxDepth"
          :can-reply="hasFunc"
          :can-edit-ansr="canEditAnsr"
          @start-reply="(a) => $emit('start-reply', a)"
          @start-edit="(a) => $emit('start-edit', a)"
          @delete-ansr="(a) => $emit('delete-ansr', a)"
          @update:composer-text="(value) => $emit('update:composerText', value)"
          @save-composer="$emit('save-composer')"
          @cancel-composer="$emit('cancel-composer')"
        />
      </div>
    </div>

    <template
      v-if="inq && hasFunc"
      #footer
    >
      <div class="board-comment-dock">
        <InqAnsrComposer
          v-if="composer && composer.mode !== 'edit'"
          :key="`${inq.inqId}-${composer.mode}-${composer.targetId}`"
          class="board-comment-dock-composer"
          :class="{ 'is-reply': replyTarget }"
          :title="replyTarget ? `↳ ${replyWriter}님에게 답글` : composer.targetId ? '댓글 작성' : '관리자 답변 등록'"
          :placeholder="replyTarget ? `${replyWriter}님에게 답글을 입력하세요` : composer.targetId ? '댓글을 입력하세요' : '답변을 입력하세요'"
          :text="composer.text"
          :mention-path="mentionPath"
          :save-disabled="!composer.text.trim()"
          :hide-cancel="composer.mode === 'new'"
          save-label="등록"
          plain-text
          skip-auto-scroll
          @update:text="(value) => $emit('update:composerText', value)"
          @save="$emit('save-composer')"
          @cancel="$emit('cancel-composer')"
        />
      </div>
      <div class="modal-side-footer">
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
import { UiButton, UiDrawer, UiSelect } from '@leechanyong/ispark-ui'
import type { InqAnsr, InqComposer, InqFile, InqFilePreviewResponse, InqItem } from '~/types/inq'
import InqAnswerList from '~/components/inq/InqAnswerList.vue'
import InqAnsrComposer from '~/components/inq/InqAnsrComposer.vue'
import InqDetailContent from '~/components/inq/InqDetailContent.vue'

const props = defineProps<{
  isOpen: boolean
  inq: InqItem | null
  targetCommentId?: string
  files: InqFile[]
  /** 부모 → 자식 순서로 정렬된 답변·댓글 */
  answers: InqAnsr[]
  composer: InqComposer | null
  /** 현재 문의 처리상태의 배지 구분값 — 배지 색 */
  statusFlag: string | null
  /** 답변·댓글 최대 단계 — 들여쓰기 한도 */
  maxDepth: number
  statusDraft: string
  canSaveStatus: boolean
  isSavingStatus: boolean
  statusOptions: { label: string; value: string }[]
  /** 메뉴 기능 권한 — 상태 변경·답변·삭제 */
  hasFunc: boolean
  /** 첨부파일 미리보기 URL 발급 */
  fetchPreview: (inqFileId: string) => Promise<InqFilePreviewResponse>
}>()

const mentionPath = computed(() => props.inq
  ? `/inq/manage/mention/users.do?inqId=${encodeURIComponent(props.inq.inqId)}`
  : '')

const replyTarget = computed(() => props.composer?.mode === 'reply'
  ? props.answers.find((answer) => answer.ansrId === props.composer?.targetId)
  : undefined)
const replyWriter = computed(() => replyTarget.value?.depth === 1
  ? '관리자'
  : replyTarget.value?.ansrUserNm || replyTarget.value?.ansrUserId || '작성자')

// 답글을 누르면 하단 입력창으로 바로 커서를 옮긴다 (아이디어 댓글과 동일)
watch(
  () => replyTarget.value?.ansrId,
  (ansrId) => {
    if (ansrId) document.querySelector<HTMLTextAreaElement>('.board-comment-dock textarea')?.focus()
  },
  { flush: 'post' },
)

defineEmits<{
  close: []
  delete: []
  'download-file': [file: InqFile]
  'update:statusDraft': [value: string]
  'save-status': []
  'start-reply': [a: InqAnsr]
  'start-edit': [a: InqAnsr]
  'delete-ansr': [a: InqAnsr]
  'update:composerText': [value: string]
  'save-composer': []
  'cancel-composer': []
}>()

/** 관리자 화면은 기능 권한이 있으면 모든 답변·댓글을 수정·삭제할 수 있다 */
const canEditAnsr = () => props.hasFunc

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
