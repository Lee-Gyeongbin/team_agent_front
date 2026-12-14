<template>
  <section
    class="inq-detail-section inq-answer-section"
    :class="{ 'is-empty': !answers.length }"
    aria-label="답변내용"
  >
    <article
      v-for="answer in answers"
      :key="answer.ansrId"
      class="inq-answer-entry"
    >
      <!-- 옅은 테마색 머리띠 — 아이콘 + "관리자 답변" + 작성자·답변일 -->
      <header class="notice-detail-header inq-answer-head">
        <h3 class="inq-section-heading inq-answer-title">
          <UiIcon
            class="inq-answer-icon"
            name="message-circle-reply"
            size="20"
          />
          관리자 답변
        </h3>
        <!-- 문의내역 작성자·작성일과 같은 형식 -->
        <div class="notice-detail-meta detail-meta-line">
          <p class="notice-detail-writer">
            <span class="detail-meta-label">작성자</span> {{ answer.ansrUserNm || answer.ansrUserId }}
          </p>
          <span
            class="detail-meta-divider"
            aria-hidden="true"
          />
          <p class="notice-detail-date">
            <span class="detail-meta-label">답변일</span> {{ answer.createDt }}
            <span v-if="isEditedAt(answer.createDt, answer.modifyDt)">(수정됨)</span>
          </p>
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

    <!-- 등록된 답변이 없어도 "관리자 답변" 박스를 그린다 — 관리 권한이면 등록창, 아니면 빈 상태 -->
    <article
      v-if="!answers.length"
      class="inq-answer-entry"
    >
      <header class="notice-detail-header inq-answer-head">
        <h3 class="inq-section-heading inq-answer-title">
          <UiIcon
            class="inq-answer-icon"
            name="message-circle-reply"
            size="20"
          />
          관리자 답변
        </h3>
      </header>
      <!-- 관리자 답변 등록창 — 저장은 패널 하단 저장 버튼에서 한다 -->
      <InqAnsrComposer
        v-if="isDraftVisible"
        class="inq-answer-inline-editor"
        placeholder="답변 내용을 입력하세요"
        :text="answerDraft ?? ''"
        :mention-path="mentionPath"
        :disabled="saving"
        plain-text
        hide-actions
        skip-auto-scroll
        @update:text="(value) => $emit('update:answerDraft', value)"
      />
      <UiEmpty
        v-else
        class="inq-answer-empty"
        :class="{ 'inq-secret-empty': masked }"
        :title="masked ? SECRET_NOTICE : '등록된 답변이 없습니다.'"
      />
    </article>

    <!-- 답변이 이미 있을 때 추가 답변 등록창 -->
    <InqAnsrComposer
      v-else-if="isDraftVisible"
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
import { UiIcon } from '@leechanyong/ispark-ui'
import InqAnsrComposer from '~/components/inq/InqAnsrComposer.vue'
import type { InqAnsr, InqComposer } from '~/types/inq'
import { SECRET_NOTICE, highlightInqMentions, isEditedAt, toInqAnswerHtml } from '~/utils/inq/inqUtil'

const props = defineProps<{
  answers: InqAnsr[]
  /** 답변 수정 중인 입력 상태 */
  composer?: InqComposer | null
  /** 새 관리자 답변 입력값 — 넘기면(관리 권한일 때) 답변 등록창을 항상 띄운다 */
  answerDraft?: string | null
  canManage?: boolean
  /** 열람 권한 없는 비밀글 — 빈 상태 문구 대신 열람 불가 안내 */
  masked?: boolean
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
