<template>
  <div
    ref="root"
    class="inq-composer"
    :class="{ 'is-new': isNew }"
  >
    <p
      v-if="title"
      class="inq-sub-title"
    >
      {{ title }}
    </p>
    <slot>
      <InqRichEditor
        v-if="!plainText"
        :model-value="text"
        allow-images
        :placeholder="placeholder ?? (isNew ? '관리자 답변 내용을 입력하세요' : '내용을 입력하세요')"
        :disabled="disabled"
        @update:model-value="(value) => $emit('update:text', value)"
      />
      <textarea
        v-else
        :value="plainTextValue"
        class="inq-composer-text"
        rows="3"
        :placeholder="placeholder ?? '내용을 입력하세요'"
        :aria-label="title ?? placeholder ?? '내용'"
        :disabled="disabled"
        @keydown="onPlainTextKeydown"
        @input="updatePlainText"
        @compositionstart="onCompositionStart"
        @compositionend="onCompositionEnd"
      />
      <div v-if="plainText" class="inq-composer-count">
        {{ plainTextLength.toLocaleString('ko-KR') }}/{{ MAX_COMMENT_LENGTH.toLocaleString('ko-KR') }}자
      </div>
    </slot>
    <div class="inq-cmt-actions end">
      <UiButton
        v-if="!hideCancel"
        variant="outline"
        size="sm"
        :disabled="disabled"
        @click="$emit('cancel')"
      >
        취소
      </UiButton>
      <UiButton
        variant="primary"
        size="sm"
        :disabled="disabled || saveDisabled"
        @click="$emit('save')"
      >
        {{ saveLabel ?? '저장' }}
      </UiButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiButton } from '@leechanyong/ispark-ui'
import InqRichEditor from '~/components/inq/InqRichEditor.vue'
import { sanitizeMyDocPreviewHtml } from '~/utils/myDocuments/myDocPreviewUtil'
import { blockInsertKeyAtLimit } from '~/utils/inq/inqUtil'

const props = defineProps<{
  title?: string
  text: string
  plainText?: boolean
  /** 관리자 답변 신규 등록 입력창 */
  isNew?: boolean
  hideCancel?: boolean
  disabled?: boolean
  saveDisabled?: boolean
  saveLabel?: string
  skipAutoScroll?: boolean
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:text': [value: string]
  save: []
  cancel: []
}>()

const MAX_COMMENT_LENGTH = 3000
const plainTextValue = ref('')
const plainTextLength = computed(() => Array.from(plainTextValue.value).length)
let lastEmittedText: string | undefined
/** 글자수 제한을 적용해 확정된 길이 — 조합 중 글자는 포함하지 않는다 (불러온 값이 이미 초과면 늘어나지만 않게 하는 기준) */
let committedLength = 0

watch(
  () => [props.plainText, props.text] as const,
  ([plainText, html]) => {
    if (!import.meta.client || !plainText || html === lastEmittedText) return
    lastEmittedText = undefined
    const doc = new DOMParser().parseFromString(sanitizeMyDocPreviewHtml(html), 'text/html')
    doc.body.querySelectorAll('br').forEach((lineBreak) => lineBreak.replaceWith('\n'))
    doc.body.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, tr').forEach((block) => {
      if (block.nextElementSibling) block.after('\n')
    })
    plainTextValue.value = doc.body.textContent ?? ''
    committedLength = plainTextLength.value
  },
  { immediate: true },
)

/** 한글 등 IME 조합 중 여부 — 조합 중에 textarea 값을 바꾸면 다음 조합 글자가 마지막 글자를 덮어쓴다 */
let isComposing = false

/** 한도(3000자)에 도달했고 선택 영역이 없으면 글자 입력 키 자체를 막는다 (한글 조합도 시작되지 않게) */
function onPlainTextKeydown(event: KeyboardEvent) {
  const input = event.target as HTMLTextAreaElement
  if (input.selectionStart !== input.selectionEnd) return
  if (Array.from(input.value).length < Math.max(MAX_COMMENT_LENGTH, committedLength)) return
  blockInsertKeyAtLimit(event, input, (locked) => {
    input.readOnly = locked
  })
}

function onCompositionStart() {
  isComposing = true
}

function onCompositionEnd(event: CompositionEvent) {
  isComposing = false
  const input = event.target as HTMLTextAreaElement
  // 연속 입력("가나")이면 compositionend 직후 다음 조합이 바로 시작되므로, 조합이 완전히 끝난 뒤에 반영한다
  setTimeout(() => {
    if (!isComposing) applyPlainText(input, true)
  })
}

function updatePlainText(event: Event) {
  const input = event.target as HTMLTextAreaElement
  // 조합 중에는 textarea 값은 건드리지 않고 글자수·내용만 실시간 반영한다 (초과분 정리는 조합이 끝난 뒤)
  if ((event instanceof InputEvent && event.isComposing) || isComposing) {
    if (Array.from(input.value).length > Math.max(MAX_COMMENT_LENGTH, committedLength)) {
      // 한도 초과 조합은 바로 끝낸다 — 조합 중에 값을 자르면 IME가 마지막 글자를 덮어쓰므로, blur로 조합을 확정한 뒤 잘라내고 다시 포커스
      input.blur()
      setTimeout(() => {
        isComposing = false
        applyPlainText(input, true)
        input.focus({ preventScroll: true })
      })
      return
    }
    emitPlainText(input.value)
    return
  }
  applyPlainText(input)
}

/**
 * 한도를 넘는 입력 처리 — 본문 에디터(InqRichEditor)와 같은 기준
 * - 일반 입력·붙여넣기: 넘치면 통째로 무시 (남은 칸만큼 일부만 들어가지 않음)
 * - IME 조합(한글): 조합이 끝난 뒤 넘친 글자만 커서 바로 앞에서 잘라낸다
 */
function applyPlainText(input: HTMLTextAreaElement, fromComposition = false) {
  let value = input.value
  const chars = Array.from(value)
  const overflow = chars.length - Math.max(MAX_COMMENT_LENGTH, committedLength)
  if (overflow > 0 && !fromComposition) {
    // 입력 전 값으로 되돌리고, 커서는 입력 시작 위치로
    const caret = Math.max(0, input.selectionEnd - (value.length - plainTextValue.value.length))
    input.value = plainTextValue.value
    input.setSelectionRange(caret, caret)
    return
  }
  if (overflow > 0) {
    // 초과분은 방금 조합한 글자(커서 바로 앞)에서 잘라낸다 — 기존 글자는 유지
    const cursor = Array.from(value.slice(0, input.selectionEnd)).length
    const start = Math.max(0, cursor - overflow)
    chars.splice(start, cursor - start)
    value = chars.join('')
    let caret = chars.slice(0, start).join('').length
    // 그래도 넘치면(커서가 앞쪽에 있는 등) 마지막으로 한도 안이던 값으로 되돌린다 — 어떤 경우에도 한도를 넘지 않게
    if (chars.length > Math.max(MAX_COMMENT_LENGTH, committedLength)) {
      value = plainTextValue.value
      chars.splice(0, chars.length, ...Array.from(value))
      caret = value.length
    }
    input.value = value
    input.setSelectionRange(caret, caret)
  }
  committedLength = chars.length
  emitPlainText(value)
}

function emitPlainText(value: string) {
  if (value === plainTextValue.value) return
  plainTextValue.value = value
  const container = document.createElement('div')
  container.textContent = value
  lastEmittedText = value.trim() ? container.innerHTML.replace(/\n/g, '<br>') : ''
  emit('update:text', lastEmittedText)
}

/** 입력창이 열리면 저장·취소 버튼까지 보이도록 스크롤 영역 안으로 가져온다 */
const root = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null
let stopTimer: ReturnType<typeof setTimeout> | null = null
onMounted(() => {
  if (props.skipAutoScroll) return
  const el = root.value
  if (!el) return
  const reveal = () => el.scrollIntoView({ block: 'nearest' })
  nextTick(reveal)
  // 에디터가 늦게 그려져 높이가 늘어나므로, 사용자가 조작하기 전까지(최대 5초) 크기 변화에 맞춰 다시 맞춘다
  resizeObserver = new ResizeObserver(reveal)
  resizeObserver.observe(el)
  const stop = () => resizeObserver?.disconnect()
  el.addEventListener('pointerdown', stop, { once: true })
  el.addEventListener('keydown', stop, { once: true })
  stopTimer = setTimeout(stop, 5000)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  if (stopTimer) clearTimeout(stopTimer)
})
</script>

<style scoped>
.inq-composer-count {
  color: #586474;
  font-size: 12px;
  text-align: right;
}
</style>
