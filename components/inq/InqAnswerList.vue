<template>
  <div
    v-if="answers.length"
    class="inq-answer-list"
  >
    <h4 class="inq-sub-title">관리자 답변 · 댓글</h4>
    <template
      v-for="(a, index) in answers"
      :key="a.ansrId"
    >
      <hr v-if="index > firstCommentIndex && a.upAnsrId && rootAnswerIds.has(a.upAnsrId)" class="inq-comment-divider" />
      <div
        v-if="!isEditing(a)"
        :id="`inq-ansr-${a.ansrId}`"
        class="inq-cmt"
        :class="{ 'is-reply-target': replyTargetId === a.ansrId }"
        :style="indentStyle(a)"
      >
        <div class="inq-cmt-head">
          <strong>{{ writerOf(a) }}</strong>
          <span class="inq-cmt-date">{{ toInqDateOnly(a.createDt) }}</span>
        </div>
        <button
          v-if="a.upAnsrId"
          type="button"
          class="inq-cmt-to"
          @click="scrollToAnsr(a.upAnsrId)"
        >
          → {{ writerOfId(a.upAnsrId) }}님에게 답변
        </button>
        <!-- eslint-disable vue/no-v-html -- Sanitized by toInqAnswerHtml -->
        <div
          v-if="isInqAnswerHtml(a.content)"
          class="inq-rich inq-comment-content"
          v-html="highlightInqMentions(answerContent(a))"
        />
        <!-- eslint-enable vue/no-v-html -->
        <UiMarkdownEditor
          v-else
          :key="`${a.ansrId}-${expandedIds.has(a.ansrId)}`"
          :model-value="answerContent(a)"
          :editable="false"
        />
        <button
          v-if="answerPreviews.get(a.ansrId)?.isLong"
          type="button"
          class="inq-cmt-more"
          :aria-expanded="expandedIds.has(a.ansrId)"
          @click="toggleExpanded(a.ansrId)"
        >
          {{ expandedIds.has(a.ansrId) ? '접기' : '자세히 보기' }}
        </button>
        <div
          v-if="canReply || canEditAnsr(a)"
          class="inq-cmt-actions"
        >
          <UiButton
            v-if="canReply"
            variant="outline"
            size="xs"
            :aria-pressed="replyTargetId === undefined ? undefined : replyTargetId === a.ansrId"
            @click="$emit('start-reply', a)"
          >
            답글
          </UiButton>
          <template v-if="canEditAnsr(a)">
            <UiButton
              variant="outline"
              size="xs"
              @click="$emit('start-edit', a)"
            >
              수정
            </UiButton>
            <UiButton
              variant="danger-line"
              size="xs"
              @click="$emit('delete-ansr', a)"
            >
              삭제
            </UiButton>
          </template>
        </div>
      </div>
      <InqAnsrComposer
        v-if="isComposerOn(a)"
        :key="composer?.mode"
        :save-disabled="!composer?.text.trim()"
        :title="composerTitle"
        :text="composer?.text ?? ''"
        plain-text
        :mention-path="mentionPath"
        class="inq-composer-inline"
        :style="indentStyle(a)"
        @update:text="(value) => $emit('update:composerText', value)"
        @save="$emit('save-composer')"
        @cancel="$emit('cancel-composer')"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiMarkdownEditor } from '@leechanyong/ispark-ui'
import type { InqAnsr, InqComposer } from '~/types/inq'
import {
  highlightInqMentions,
  isInqAnswerHtml,
  toHtmlPreview,
  toInqAnswerHtml,
  toInqDateOnly,
  toTextPreview,
} from '~/utils/inq/inqUtil'
import InqAnsrComposer from '~/components/inq/InqAnsrComposer.vue'

/** 단계당 들여쓰기(px) */
const INQ_ANSR_INDENT = 24

const props = defineProps<{
  targetCommentId?: string
  replyTargetId?: string
  /** 부모 → 자식 순서로 정렬된 답변·댓글 */
  answers: InqAnsr[]
  composer: InqComposer | null
  /** 답변·댓글 최대 단계 — 들여쓰기 한도 */
  maxDepth: number
  mentionPath?: string
  canReply: boolean
  canEditAnsr: (a: InqAnsr) => boolean
}>()

defineEmits<{
  'start-reply': [a: InqAnsr]
  'start-edit': [a: InqAnsr]
  'delete-ansr': [a: InqAnsr]
  'update:composerText': [value: string]
  'save-composer': []
  'cancel-composer': []
}>()

// ── 500자 넘는 답변·댓글은 앞부분만 보여 주고 '자세히 보기'로 전체 표시 ──
const answerPreviews = computed(
  () =>
    new Map(
      props.answers.map((a) => [
        a.ansrId,
        isInqAnswerHtml(a.content) ? toHtmlPreview(toInqAnswerHtml(a.content)) : toTextPreview(a.content),
      ]),
    ),
)
const expandedIds = ref(new Set<string>())
const answerContent = (a: InqAnsr) => {
  const view = answerPreviews.value.get(a.ansrId)
  if (!view) return ''
  return expandedIds.value.has(a.ansrId) ? view.full : view.preview
}
const toggleExpanded = (ansrId: string) => {
  if (!expandedIds.value.delete(ansrId)) expandedIds.value.add(ansrId)
}

const rootAnswerIds = computed(() => new Set(props.answers.filter((answer) => !answer.upAnsrId).map((answer) => answer.ansrId)))
const firstCommentIndex = computed(() =>
  props.answers.findIndex((answer) => answer.upAnsrId && rootAnswerIds.value.has(answer.upAnsrId)),
)

const writerOf = (a: InqAnsr) => (a.depth === 1 ? '관리자' : a.ansrUserNm || a.ansrUserId)

const writerOfId = (ansrId: string) => {
  const target = props.answers.find((a) => a.ansrId === ansrId)
  return target ? writerOf(target) : ''
}

const indentStyle = (a: InqAnsr) => ({ marginLeft: `${(Math.min(a.depth, props.maxDepth) - 1) * INQ_ANSR_INDENT}px` })

const composerTitle = computed(() =>
  props.composer?.mode === 'reply' ? `${writerOfId(props.composer.targetId)}님에게 답글` : '댓글 수정',
)

/** 수정 중인 댓글은 원본 대신 입력창이 그 자리에 열린다 */
const isEditing = (a: InqAnsr) => props.composer?.mode === 'edit' && props.composer.targetId === a.ansrId

/** 답글 입력창은 대상 댓글 바로 아래, 수정 입력창은 원본 자리에 둔다 (새 관리자 답변 입력창은 목록 밖) */
const isComposerOn = (a: InqAnsr) =>
  !!props.composer && props.composer.mode !== 'new' && props.composer.targetId === a.ansrId

const scrollToAnsr = (ansrId: string, blink = false) => {
  const el = document.getElementById(`inq-ansr-${ansrId}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const highlightClass = blink ? 'is-blinking' : 'is-blinking-short'
  el.classList.add(highlightClass)
  setTimeout(() => el.classList.remove(highlightClass), blink ? 3000 : 2000)
}
watch(
  () => props.answers.find((answer) => answer.ansrId === props.targetCommentId),
  (answer, _previous, onCleanup) => {
    if (!answer) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => scrollToAnsr(answer.ansrId, true))
    })
    onCleanup(() => cancelAnimationFrame(frame))
  },
  { immediate: true, flush: 'post' },
)
</script>
