<template>
  <div
    ref="root"
    class="inq-composer"
    :class="{ 'is-new': isNew }"
    @focusout="closeMentionOnFocusOut"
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
      <div
        v-else
        class="inq-mention-anchor"
      >
        <!-- 멘션 하이라이트 — textarea는 글자 일부에 색을 줄 수 없어, 같은 글자 배치의 배경 레이어를 투명한 textarea 뒤에 깐다 -->
        <div
          v-if="mentionPath"
          v-show="hasVisibleMentions"
          ref="mentionBackdrop"
          class="inq-mention-backdrop"
          aria-hidden="true"
        >
          <template
            v-for="(part, index) in mentionParts"
            :key="index"
          >
            <mark
              v-if="part.isMention"
              class="inq-mention-mark"
            >{{ part.text }}</mark>
            <template v-else>{{ part.text }}</template>
          </template>
        </div>
        <textarea
          ref="plainTextInput"
          :value="plainTextValue"
          class="inq-composer-text"
          :class="{ 'has-mention-backdrop': hasVisibleMentions }"
          rows="3"
          :placeholder="placeholder ?? '내용을 입력하세요'"
          :aria-label="title ?? placeholder ?? '내용'"
          :disabled="disabled"
          @keydown="onPlainTextKeydown"
          @input="updatePlainText"
          @click="updateMentionQuery"
          @keyup="updateMentionQuery"
          @scroll="onPlainTextScroll"
          @compositionstart="onCompositionStart"
          @compositionend="onCompositionEnd"
        />
        <!-- @ 입력 위치(커서) 바로 아래(공간이 없으면 위)에 띄우는 사용자 선택 상자 -->
        <ul
          v-if="mentionQuery && (mentionUsers.length || mentionFailed)"
          ref="mentionList"
          class="inq-mention-list"
          :style="mentionPosition"
          role="listbox"
          aria-label="멘션할 사용자"
          @mousedown="onMentionListMousedown"
        >
          <li
            v-for="(user, index) in mentionUsers"
            :key="user.createUserId"
            role="option"
            :aria-selected="index === mentionActiveIndex"
          >
            <button
              type="button"
              :class="{ 'is-active': index === mentionActiveIndex }"
              tabindex="-1"
              @mouseenter="mentionActiveIndex = index"
              @click="insertMention(user)"
            >
              <span
                class="inq-mention-avatar"
                :class="user.isAll ? 'is-all' : `tone-${mentionTone(user.createUserId)}`"
              >{{ user.isAll ? '@' : Array.from(user.userNm)[0] }}</span>
              <span class="inq-mention-name">{{ user.userNm }}</span>
              <span class="inq-mention-id">{{ user.isAll ? '전사 직원 모두' : user.createUserId }}</span>
            </button>
          </li>
          <li
            v-if="mentionFailed"
            class="inq-mention-empty"
            role="status"
          >
            멘션 사용자 목록을 불러오지 못했습니다.
          </li>
        </ul>
      </div>
      <div v-if="plainText && !hideCount" class="inq-composer-count">
        {{ plainTextLength.toLocaleString('ko-KR') }}/{{ MAX_COMMENT_LENGTH.toLocaleString('ko-KR') }}자
      </div>
    </slot>
    <div
      v-if="!hideActions"
      class="inq-cmt-actions end"
    >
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
import { useApi } from '~/composables/com/useApi'
import type { MeetingUser } from '~/types/meeting'
import { sanitizeMyDocPreviewHtml } from '~/utils/myDocuments/myDocPreviewUtil'
import {
  blockInsertKeyAtLimit,
  copyTextareaTextStyles,
  getTextareaCaretRect,
  preserveInactiveInqMentions,
  splitInqMentions,
} from '~/utils/inq/inqUtil'

const props = defineProps<{
  title?: string
  text: string
  plainText?: boolean
  mentionPath?: string
  /** 관리자 답변 신규 등록 입력창 */
  isNew?: boolean
  hideCancel?: boolean
  /** 글자수(n/3,000자) 표시 숨김 — placeholder 등으로 한도를 안내할 때 */
  hideCount?: boolean
  /** 취소·저장 버튼 숨김 — 저장을 바깥(패널 하단 등)에서 할 때 */
  hideActions?: boolean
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
const activeMentions = ref<{ start: number; end: number }[]>([])
const activeMentionStarts = computed(() => new Set(activeMentions.value.map(({ start }) => start)))
const plainTextLength = computed(() => Array.from(plainTextValue.value).length)
let lastEmittedText: string | undefined
/** isAll: 맨 위 'all'(전체 멘션) 항목 */
type MentionUser = MeetingUser & { isAll?: boolean }
const { get } = useApi()
const mentionDirectory = ref<MentionUser[] | null>(null)
const mentionFailed = ref(false)
const mentionQuery = ref<{ start: number; end: number; keyword: string } | null>(null)
/** 전체 멘션 항목 — 고르면 `@all`이 들어간다 */
const MENTION_ALL: MentionUser = { createUserId: 'all', userNm: 'all', isAll: true }
/** 맨 위 all + 전사 직원 중 검색어(이름·아이디)에 맞는 사용자 — 개수 제한 없이 모두 보여주고 상자 안에서 스크롤 */
const mentionUsers = computed(() => {
  const keyword = mentionQuery.value?.keyword.toLowerCase() ?? ''
  const users = (mentionDirectory.value ?? []).filter(
    ({ userNm, createUserId }) =>
      userNm.toLowerCase().includes(keyword) || createUserId.toLowerCase().includes(keyword),
  )
  return 'all'.startsWith(keyword) ? [MENTION_ALL, ...users] : users
})
let loadingMentions = false
let mentionInput: HTMLTextAreaElement | null = null
/** 키보드(↑↓)로 고른 사용자 순번 — Enter·Tab으로 선택 */
const mentionActiveIndex = ref(0)
const mentionList = ref<HTMLElement | null>(null)
const mentionPosition = ref<Record<string, string>>({})
/** 멘션 상자 최대 높이·너비 — 스타일(.inq-mention-list)과 같은 값 */
const MENTION_LIST_MAX_HEIGHT = 220
const MENTION_LIST_WIDTH = 240

/** 멘션 상자를 @ 글자 바로 아래에 둔다 — 화면 아래 공간이 부족하면 @ 위로 */
function positionMentionList() {
  const input = mentionInput
  const query = mentionQuery.value
  if (!input || !query) return
  const caret = getTextareaCaretRect(input, query.start)
  // 입력창 안에서만 보이도록 잘라낸다 (스크롤로 @가 가려져도 상자가 입력창 밖으로 나가지 않게)
  const caretTop = Math.min(Math.max(caret.top, 0), input.clientHeight)
  const left = input.offsetLeft + Math.max(0, Math.min(caret.left, input.offsetWidth - MENTION_LIST_WIDTH))
  const spaceBelow = window.innerHeight - (input.getBoundingClientRect().top + caretTop + caret.height)
  // 기준 상자(.inq-mention-anchor, position: relative) 안 좌표
  const anchorHeight = (input.offsetParent as HTMLElement | null)?.clientHeight ?? 0
  mentionPosition.value =
    spaceBelow < MENTION_LIST_MAX_HEIGHT + 8
      ? { left: `${left}px`, bottom: `${anchorHeight - input.offsetTop - caretTop + 4}px` }
      : { left: `${left}px`, top: `${input.offsetTop + caretTop + caret.height + 4}px` }
}

/** 선택된 사용자가 상자 스크롤 영역 밖이면 보이게 */
function revealActiveMention() {
  nextTick(() => {
    mentionList.value?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' })
  })
}

async function updateMentionQuery(event: Event) {
  if (!props.mentionPath) return
  if (event instanceof KeyboardEvent && (isComposing || event.isComposing || event.key === 'Escape')) return
  const input = event.target as HTMLTextAreaElement
  mentionInput = input
  const composingInput = event instanceof InputEvent && (event.isComposing || isComposing)
  const end = input.selectionEnd
  const match = /(?:^|\s)@([^\s@]*)$/.exec(input.value.slice(0, end))
  const keyword = match?.[1]
  const previous = mentionQuery.value
  mentionQuery.value = keyword !== undefined && (composingInput || end === input.selectionStart)
    ? { start: end - keyword.length - 1, end, keyword }
    : null
  if (!mentionQuery.value) {
    mentionFailed.value = false
    return
  }
  // 검색어가 바뀌면 첫 사용자부터 다시 고른다 (↑↓ 키를 뗄 때는 유지)
  if (previous?.start !== mentionQuery.value.start || previous.keyword !== mentionQuery.value.keyword) {
    mentionActiveIndex.value = 0
  }
  positionMentionList()
  if (mentionDirectory.value || loadingMentions || mentionFailed.value) return
  loadingMentions = true
  try {
    const result = await get<{ list: MentionUser[] }>(props.mentionPath)
    mentionDirectory.value = result.list.filter((user) => user.createUserId && user.userNm)
  } catch {
    mentionFailed.value = true
  } finally {
    loadingMentions = false
  }
}

/** 아바타 색 — 같은 사용자는 항상 같은 색 (아이디 글자 코드 합으로 5색 중 하나) */
const MENTION_TONE_COUNT = 5
const mentionTone = (userId: string) =>
  Array.from(userId).reduce((sum, char) => sum + (char.codePointAt(0) ?? 0), 0) % MENTION_TONE_COUNT

// ── 입력창 멘션 하이라이트 (배경 레이어) ──
const plainTextInput = ref<HTMLTextAreaElement | null>(null)
const mentionBackdrop = ref<HTMLElement | null>(null)
/** 마지막 줄이 빈 줄이면 배경 레이어 높이가 한 줄 모자라므로 보이지 않는 글자를 덧붙인다 */
const ZERO_WIDTH_SPACE = String.fromCharCode(0x200b)
const mentionParts = computed(() => {
  const text = preserveInactiveInqMentions(plainTextValue.value, activeMentionStarts.value)
  return splitInqMentions(text.endsWith('\n') ? `${text}${ZERO_WIDTH_SPACE}` : text)
})
const hasVisibleMentions = computed(
  () => Boolean(props.mentionPath) && mentionParts.value.some((part) => part.isMention),
)

/** 배경 레이어를 textarea와 같은 글자 배치·스크롤 위치로 맞춘다 */
function syncMentionBackdrop() {
  const input = plainTextInput.value
  const backdrop = mentionBackdrop.value
  if (!input || !backdrop) return
  copyTextareaTextStyles(input, backdrop)
  // 세로 스크롤바가 생기면 줄바꿈 폭이 줄어드므로 배경 레이어에도 스크롤바 자리를 둔다
  backdrop.style.overflowY = input.scrollHeight > input.clientHeight ? 'scroll' : 'hidden'
  backdrop.scrollTop = input.scrollTop
}

function onPlainTextScroll() {
  if (mentionBackdrop.value && plainTextInput.value) mentionBackdrop.value.scrollTop = plainTextInput.value.scrollTop
  positionMentionList()
}

// 내용이 바뀌면 그려진 뒤 스크롤바 유무·스크롤 위치를 다시 맞춘다
watch(plainTextValue, () => nextTick(syncMentionBackdrop))

let backdropObserver: ResizeObserver | null = null
onMounted(() => {
  if (!plainTextInput.value || !mentionBackdrop.value) return
  // 입력창 크기 조절(resize)·화면 폭 변화에 맞춰 다시 맞춘다
  backdropObserver = new ResizeObserver(syncMentionBackdrop)
  backdropObserver.observe(plainTextInput.value)
})
onBeforeUnmount(() => backdropObserver?.disconnect())

/** 멘션 상자 스크롤바를 누르고 있는 중 — 이때는 입력창 포커스가 빠져도 상자를 닫지 않는다 */
let isScrollingMentionList = false

function onMentionListMousedown(event: MouseEvent) {
  // 항목 클릭: 기본 동작을 막아 입력창 포커스를 유지 (포커스가 빠지면 상자가 닫힘)
  if (event.target !== event.currentTarget) {
    event.preventDefault()
    return
  }
  // 스크롤바(상자 자체) 누름: 기본 동작을 막으면 스크롤바 드래그가 안 되므로 그대로 두고, 손을 떼면 입력창으로 포커스를 되돌린다
  isScrollingMentionList = true
  window.addEventListener(
    'mouseup',
    () => {
      isScrollingMentionList = false
      mentionInput?.focus({ preventScroll: true })
    },
    { once: true },
  )
}

function closeMentionOnFocusOut(event: FocusEvent) {
  if (isScrollingMentionList) return
  if (!(event.relatedTarget instanceof Node) || !root.value?.contains(event.relatedTarget)) {
    mentionQuery.value = null
    mentionFailed.value = false
  }
}

function insertMention(user: MentionUser) {
  const query = mentionQuery.value
  const input = mentionInput
  if (!query || !input || props.disabled) return
  const mention = user.isAll ? '@all ' : `@${user.userNm}(${user.createUserId}) `
  const value = input.value.slice(0, query.start) + mention + input.value.slice(query.end)
  if (Array.from(value).length > MAX_COMMENT_LENGTH) {
    openToast({ message: '멘션을 포함해 최대 3,000자까지 입력할 수 있습니다.', type: 'warning' })
    return
  }
  input.setRangeText(mention, query.start, query.end, 'end')
  applyPlainText(input, false, { start: query.start, end: query.start + mention.trimEnd().length })
  mentionQuery.value = null
  input.focus()
}
/** 글자수 제한을 적용해 확정된 길이 — 조합 중 글자는 포함하지 않는다 (불러온 값이 이미 초과면 늘어나지만 않게 하는 기준) */
let committedLength = 0

watch(
  () => [props.plainText, props.text] as const,
  ([plainText, html]) => {
    if (!import.meta.client || !plainText || html === lastEmittedText) return
    mentionQuery.value = null
    lastEmittedText = undefined
    const doc = new DOMParser().parseFromString(sanitizeMyDocPreviewHtml(html), 'text/html')
    doc.body.querySelectorAll('br').forEach((lineBreak) => lineBreak.replaceWith('\n'))
    doc.body.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, tr').forEach((block) => {
      if (block.nextElementSibling) block.after('\n')
    })
    const mentions: typeof activeMentions.value = []
    let offset = 0
    const parts = splitInqMentions(doc.body.textContent ?? '')
    for (const part of parts) {
      if (part.isMention) mentions.push({ start: offset, end: offset + part.text.length })
      offset += part.text.length
    }
    activeMentions.value = mentions
    plainTextValue.value = parts.map(({ text }) => text).join('')
    committedLength = plainTextLength.value
  },
  { immediate: true },
)

/** 한글 등 IME 조합 중 여부 — 조합 중에 textarea 값을 바꾸면 다음 조합 글자가 마지막 글자를 덮어쓴다 */
let isComposing = false

/** 한도(3000자)에 도달했고 선택 영역이 없으면 글자 입력 키 자체를 막는다 (한글 조합도 시작되지 않게) */
function onPlainTextKeydown(event: KeyboardEvent) {
  if (mentionQuery.value && !event.isComposing && !isComposing) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      mentionQuery.value = null
      return
    }
    // 멘션 상자가 열려 있으면 ↑↓로 고르고 Enter·Tab으로 선택 (줄바꿈·포커스 이동 대신)
    const count = mentionUsers.value.length
    if (count && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      mentionActiveIndex.value = (mentionActiveIndex.value + (event.key === 'ArrowDown' ? 1 : count - 1)) % count
      revealActiveMention()
      return
    }
    const activeUser = mentionUsers.value[mentionActiveIndex.value]
    if (activeUser && (event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
      event.preventDefault()
      insertMention(activeUser)
      return
    }
  }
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
    if (!isComposing) {
      applyPlainText(input, true)
      if (document.activeElement === input) void updateMentionQuery(event)
    }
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
    emitPlainText(input.value, input.selectionEnd)
    void updateMentionQuery(event)
    return
  }
  applyPlainText(input)
  void updateMentionQuery(event)
}

/**
 * 한도를 넘는 입력 처리 — 본문 에디터(InqRichEditor)와 같은 기준
 * - 일반 입력·붙여넣기: 넘치면 통째로 무시 (남은 칸만큼 일부만 들어가지 않음)
 * - IME 조합(한글): 조합이 끝난 뒤 넘친 글자만 커서 바로 앞에서 잘라낸다
 */
function applyPlainText(input: HTMLTextAreaElement, fromComposition = false, selectedMention?: { start: number; end: number }) {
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
  emitPlainText(value, input.selectionEnd, selectedMention)
}

function emitPlainText(value: string, caret: number, selectedMention?: { start: number; end: number }) {
  const previous = plainTextValue.value
  if (value === previous && !selectedMention) return
  if (value !== previous) {
    // Anchor the unchanged suffix after the caret to distinguish repeated characters.
    let oldEnd = previous.length
    let newEnd = value.length
    while (oldEnd > 0 && newEnd > caret && previous[oldEnd - 1] === value[newEnd - 1]) {
      oldEnd--
      newEnd--
    }
    let start = 0
    while (start < oldEnd && start < newEnd && previous[start] === value[start]) start++
    const shift = newEnd - oldEnd
    activeMentions.value = activeMentions.value.flatMap((mention) => {
      if (mention.end <= start) return [mention]
      if (mention.start >= oldEnd) return [{ start: mention.start + shift, end: mention.end + shift }]
      return []
    })
  }
  if (selectedMention && !activeMentions.value.some(({ start }) => start === selectedMention.start)) {
    activeMentions.value.push(selectedMention)
  }
  plainTextValue.value = value
  const container = document.createElement('div')
  container.textContent = preserveInactiveInqMentions(value, activeMentionStarts.value)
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

<style lang="scss" scoped>
.inq-mention-anchor {
  position: relative;
}

// 멘션 하이라이트 배경 레이어 — 글자는 투명, 멘션 구간 배경만 보인다 (글자는 위의 투명 textarea가 그림)
.inq-mention-backdrop {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  overflow: hidden;
  border-color: transparent;
  background: #fff;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  pointer-events: none;
}

// 글자 폭이 바뀌면 textarea(커서·선택 위치)와 어긋나므로 font-weight 대신 폭이 그대로인 획 두께(text-stroke)로 굵게 보이게 한다
.inq-mention-mark {
  border-radius: 3px;
  background: #dbe7ff;
  box-shadow: 0 0 0 1px #dbe7ff;
  color: var(--color-primary-dark);
  -webkit-text-stroke: 0.4px currentColor;
}

// 글자는 배경 레이어가 그리고 textarea는 커서·선택·입력만 담당 (글자만 투명, 커서 색은 color 그대로)
.inq-composer-text.has-mention-backdrop {
  position: relative;
  background: transparent;
  -webkit-text-fill-color: transparent;

  &::placeholder {
    -webkit-text-fill-color: initial;
  }

  // 크롬은 맞춤법 오류 단어를 하이라이트 층에서 color로 다시 그려 text-fill-color 투명이 풀린다
  // → 배경 레이어 글자와 겹쳐 그 단어만 굵어 보이므로, 밑줄은 두고 글자만 투명하게 한다
  &::spelling-error,
  &::grammar-error {
    color: transparent;
  }
}

// 커서 옆 작은 선택 상자 — 너비·최대 높이는 스크립트의 MENTION_LIST_WIDTH / MENTION_LIST_MAX_HEIGHT와 같은 값
.inq-mention-list {
  position: absolute;
  z-index: $z-dropdown;
  width: 240px;
  max-height: 220px;
  overflow-y: auto;
  margin: 0;
  padding: $spacing-xs;
  border: 1px solid $color-border;
  border-radius: $border-radius-lg;
  background: #fff;
  box-shadow: $shadow-md;
  list-style: none;

  button {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: $spacing-sm;
    width: 100%;
    padding: 5px $spacing-sm;
    border: 0;
    border-radius: $border-radius-base;
    background: transparent;
    text-align: left;
    cursor: pointer;

    &.is-active {
      background: var(--color-primary-bg);
    }
  }
}

.inq-mention-avatar {
  @include typo($body-small-bold);
  @include flex-center;
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  border-radius: 50%;

  // 전체 멘션(all)
  &.is-all {
    background: var(--color-primary);
    color: #fff;
  }

  // 사용자별 고정 색 (mentionTone)
  &.tone-0 {
    background: #e3ebff;
    color: #3c69db;
  }
  &.tone-1 {
    background: #dff5ec;
    color: #138a5e;
  }
  &.tone-2 {
    background: #fff0e3;
    color: #c75a0a;
  }
  &.tone-3 {
    background: #f1e8ff;
    color: #6d28d9;
  }
  &.tone-4 {
    background: #ffe8ef;
    color: #c42b5c;
  }
}

.inq-mention-name {
  @include typo($body-medium-medium);
  @include ellipsis(1);
  color: $color-text-heading;
}

.inq-mention-id {
  @include typo($body-small);
  @include ellipsis(1);
  flex-shrink: 1;
  margin-left: auto;
  color: $color-text-muted;
}

.inq-mention-empty {
  @include typo($body-small);
  padding: 6px $spacing-sm;
  color: $color-text-muted;
}

.inq-composer-count {
  color: #586474;
  font-size: 12px;
  text-align: right;
}
</style>
