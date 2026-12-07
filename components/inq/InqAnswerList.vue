<template>
  <section
    v-if="answers.length || isDraftVisible"
    class="inq-detail-section inq-answer-section"
    aria-label="답변내역"
  >
    <h3 class="inq-section-heading inq-answer-heading">답변내역</h3>

    <article
      v-for="answer in answers"
      :key="answer.ansrId"
      class="inq-answer-entry"
    >
      <header class="notice-detail-header">
        <!-- 문의내역 작성자·작성일과 같은 형식 -->
        <div class="notice-detail-meta flex items-center">
          <p class="notice-detail-writer">작성자 | {{ answer.ansrUserNm || answer.ansrUserId }}</p>
          <span class="notice-detail-divider">·</span>
          <p class="notice-detail-date">답변일 | {{ answer.createDt }}</p>
        </div>
      </header>
      <InqAnsrComposer
        v-if="canManage && composer?.mode === 'edit' && composer.targetId === answer.ansrId"
        class="inq-answer-inline-editor"
        placeholder="답변 내용을 수정하세요"
        :text="composer.text"
        :mention-path="mentionPath"
        :disabled="saving"
        plain-text
        hide-actions
        @update:text="(value) => $emit('update:composerText', value)"
      />
      <!-- eslint-disable vue/no-v-html — toInqAnswerHtml sanitizes stored content -->
      <div
        v-else
        class="inq-rich"
        v-html="renderAnswer(answer)"
      />
      <!-- eslint-enable vue/no-v-html -->
    </article>

    <!-- 관리자 답변 등록창 — 항상 띄워 두고, 저장은 패널 하단 저장 버튼에서 한다 -->
    <InqAnsrComposer
      v-if="isDraftVisible"
      class="inq-answer-editor"
      title="답변 등록"
      placeholder="답변 내용을 입력하세요"
      :text="answerDraft ?? ''"
      :mention-path="mentionPath"
      :disabled="saving"
      plain-text
      hide-actions
      skip-auto-scroll
      @update:text="(value) => $emit('update:answerDraft', value)"
    />
  </section>
</template>

<script setup lang="ts">
import InqAnsrComposer from '~/components/inq/InqAnsrComposer.vue'
import type { InqAnsr, InqComposer } from '~/types/inq'
import { highlightInqMentions, toInqAnswerHtml } from '~/utils/inq/inqUtil'

const props = defineProps<{
  answers: InqAnsr[]
  /** 답변 수정 중인 입력 상태 */
  composer?: InqComposer | null
  /** 새 관리자 답변 입력값 — 넘기면(관리 권한일 때) 답변 등록창을 항상 띄운다 */
  answerDraft?: string | null
  canManage?: boolean
  saving?: boolean
  mentionPath?: string
}>()

defineEmits<{
  'update:composerText': [value: string]
  'update:answerDraft': [value: string]
}>()

const isDraftVisible = computed(() => !!props.canManage && props.answerDraft != null)

const renderAnswer = (answer: InqAnsr) => highlightInqMentions(toInqAnswerHtml(answer.content))
</script>
