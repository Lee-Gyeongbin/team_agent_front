<template>
  <div class="meeting2-editor inq-rich-editor" :inert="disabled">
    <MeetingEditorToolbar :allow-images="allowImages" />
    <div class="meeting2-editor-relative">
      <MeetingEditorBody />
    </div>
    <div v-if="maxLength" class="inq-editor-count">
      {{ characterCount.toLocaleString('ko-KR') }}/{{ maxLength.toLocaleString('ko-KR') }}자
    </div>
  </div>
</template>

<script setup lang="ts">
import { useEditor } from '@tiptap/vue-3'
import { Extension, type Editor } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import MeetingEditorToolbar from '~/components/meeting/MeetingEditorToolbar.vue'
import { meetingEditorExtensions } from '~/composables/meeting/meetingEditorExtensions'
import MeetingEditorBody from '~/components/meeting/MeetingEditorBody.vue'
import { meetingEditorKey, meetingSourceViewKey } from '~/composables/meeting/meetingEditorKey'
import { useEditorSourceView } from '~/composables/com/useEditorSourceView'
import { blockInsertKeyAtLimit } from '~/utils/inq/inqUtil'

const props = withDefaults(defineProps<{
  modelValue: string
  placeholder?: string
  disabled?: boolean
  allowImages?: boolean
  maxLength?: number
}>(), {
  placeholder: '내용을 입력하세요',
})
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

// ── 내용 에디터(Tiptap) — 회의록 에디터(MeetingEditorPanel)와 같은 확장·툴바, HTML 문자열로 저장 (이미지는 첨부파일로) ──

/** 마지막으로 formData에 반영한 내용 — 부모가 되돌려준 같은 값으로 에디터를 다시 채우지 않기 위함 */
let lastHtml = props.modelValue
let syncingContent = false
const characterCount = ref(0)
/** 글자수 — 댓글 입력창(textarea)과 같은 기준: 문단 구분(Enter)·줄바꿈(Shift+Enter) 모두 1자, 빈 줄도 1자 */
const countDocument = (doc: ProseMirrorNode) => {
  let length = 0
  let textBlocks = 0
  doc.descendants((node) => {
    if (node.isTextblock) textBlocks++
    else if (node.isText) length += Array.from(node.text ?? '').length
    else if (node.type.name === 'hardBreak') length++
  })
  // 목록·표 등으로 끝나면 에디터가 빈 문단을 자동으로 붙이므로(TrailingNode) 그 문단은 세지 않는다
  const last = doc.lastChild
  const beforeLast = doc.childCount > 1 ? doc.child(doc.childCount - 2) : null
  if (last?.isTextblock && last.content.size === 0 && beforeLast && !beforeLast.isTextblock) textBlocks--
  return length + Math.max(0, textBlocks - 1)
}

/** HTML 소스 보기용 글자수 — countDocument와 같은 기준 (문단 p·제목·코드블록 사이 1자, br 1자) */
const countHtml = (html: string) => {
  const body = new DOMParser().parseFromString(html, 'text/html').body
  body.querySelectorAll('br').forEach((node) => node.replaceWith('\n'))
  const textBlocks = body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, pre').length
  return Array.from(body.textContent ?? '').length + Math.max(0, textBlocks - 1)
}

/** 글자수 제한을 적용해 확정된 길이 — 조합 중 글자는 포함하지 않는다 (불러온 값이 이미 초과면 늘어나지만 않게 하는 기준) */
let committedLength = 0
let trimTimer: ReturnType<typeof setTimeout> | null = null
/** 마지막으로 한도 안이던 문서 — 잘라내기로 해결이 안 될 때 되돌릴 기준 */
let lastValidDoc: ProseMirrorNode | null = null

const lengthLimit = Extension.create({
  name: 'inqBodyLengthLimit',
  addProseMirrorPlugins() {
    return [new Plugin({
      props: {
        // 한도에 도달했고 선택 영역이 없으면 글자 입력 키 자체를 막는다 (한글 조합도 시작되지 않게)
        handleKeyDown(view, event) {
          if (props.maxLength === undefined || !view.state.selection.empty) return false
          if (countDocument(view.state.doc) < Math.max(props.maxLength, committedLength)) return false
          return blockInsertKeyAtLimit(event, view.dom, (locked) => {
            view.dom.contentEditable = locked ? 'false' : 'true'
          })
        },
      },
      filterTransaction(transaction, state) {
        if (syncingContent || !transaction.docChanged || props.maxLength === undefined) return true
        // 한글 등 IME 조합 중에는 막지 않는다 — 막으면 DOM과 상태가 어긋나 다음 글자가 마지막 글자를 덮어쓴다 (초과분은 trimOverflow에서 정리)
        if (editor.value?.view.composing) return true
        const nextLength = countDocument(transaction.doc)
        return nextLength <= Math.max(props.maxLength, committedLength) || nextLength <= countDocument(state.doc)
      },
    })]
  },
})

/** 한도 초과분을 커서 바로 앞(방금 입력한 글자)에서 잘라낸다 — 기존 글자는 유지 */
function trimOverflow() {
  const instance = editor.value
  if (!instance || instance.isDestroyed || props.maxLength === undefined) return
  const { state } = instance.view
  let overflow = countDocument(state.doc) - Math.max(props.maxLength, committedLength)
  if (overflow > 0) {
    const tr = state.tr
    let pos = state.selection.from
    while (overflow > 0) {
      const before = tr.doc.resolve(pos).nodeBefore
      if (!before?.isText || !before.text) break
      const lastChar = Array.from(before.text).pop() ?? ''
      tr.delete(pos - lastChar.length, pos)
      pos -= lastChar.length
      overflow--
    }
    // 그래도 넘치면(커서 앞이 글자가 아닌 등) 마지막으로 한도 안이던 내용으로 되돌린다 — 어떤 경우에도 한도를 넘지 않게
    if (overflow > 0 && lastValidDoc) tr.replaceWith(0, tr.doc.content.size, lastValidDoc.content)
    if (tr.docChanged) instance.view.dispatch(tr)
  }
  const length = countDocument(instance.view.state.doc)
  // 한도 기준(committedLength)은 줄어들 수만 있다 — 잘라낸 뒤에도 넘치는 상태를 기준으로 삼지 않는다
  if (length <= Math.max(props.maxLength, committedLength)) {
    committedLength = length
    lastValidDoc = instance.view.state.doc
  }
}

/** 조합 중 한도를 넘으면 blur로 조합을 바로 확정시킨 뒤 잘라내고 다시 포커스 (조합 중에 직접 자르면 IME가 마지막 글자를 덮어씀) */
function endCompositionAndTrim() {
  const instance = editor.value
  if (!instance || trimTimer) return
  const { view } = instance
  view.dom.blur()
  const run = () => {
    // ProseMirror는 compositionend 후 20ms 뒤에 조합을 마무리하므로 그 이후에 자른다
    if (view.composing) {
      trimTimer = setTimeout(run, 30)
      return
    }
    trimTimer = null
    trimOverflow()
    view.focus()
  }
  trimTimer = setTimeout(run, 50)
}

function checkLength(instance: Editor) {
  if (props.maxLength === undefined) return
  const length = countDocument(instance.state.doc)
  if (syncingContent) {
    committedLength = length
    lastValidDoc = instance.state.doc
    return
  }
  if (length <= Math.max(props.maxLength, committedLength)) {
    if (!instance.view.composing) {
      committedLength = length
      lastValidDoc = instance.state.doc
    }
    return
  }
  if (instance.view.composing) endCompositionAndTrim()
  else setTimeout(trimOverflow)
}

const editor = useEditor({
  content: props.modelValue,
  editable: !props.disabled,
  extensions: [
    ...meetingEditorExtensions({ placeholder: props.placeholder, allowImages: props.allowImages }),
    ...(props.maxLength === undefined ? [] : [lengthLimit]),
  ],
  onCreate: ({ editor: instance }) => {
    characterCount.value = countDocument(instance.state.doc)
    committedLength = characterCount.value
    lastValidDoc = instance.state.doc
  },
  onTransaction: ({ editor: instance, transaction }) => {
    if (!transaction.docChanged) return
    characterCount.value = countDocument(instance.state.doc)
    checkLength(instance)
  },
  onUpdate: ({ editor: instance }) => {
    // 내용이 없으면 빈 값으로 전달 (필수값 검사용, 표만 있어도 내용으로 본다)
    lastHtml = instance.isEmpty ? '' : instance.getHTML()
    emit('update:modelValue', lastHtml)
  },
  editorProps: {
    // 상세 화면과 같은 본문 스타일(.inq-rich) 적용
    attributes: { class: 'inq-rich', spellcheck: 'false' },
  },
})

// 툴바·본문(회의록 컴포넌트)에서 inject 하는 에디터 인스턴스와 HTML 소스 보기 상태
provide(meetingEditorKey, editor)
const sourceView = useEditorSourceView(editor, { formatHtml: props.maxLength === undefined })
provide(meetingSourceViewKey, sourceView)

// 수정할 문의를 바꾸거나 폼이 초기화되면 에디터 내용도 맞춘다
watch(
  () => props.modelValue,
  (value) => {
    if (!editor.value || value === lastHtml) return
    lastHtml = value
    sourceView.isSourceView.value = false
    syncingContent = true
    try {
      editor.value.commands.setContent(value, { emitUpdate: false })
    } finally {
      syncingContent = false
    }
  },
)

// HTML 소스 보기 중에는 textarea 값을 그대로 formData에 전달 (저장 시 소스 편집 내용이 반영되도록)
watch(sourceView.sourceHtml, (html) => {
  if (!sourceView.isSourceView.value) return
  if (props.maxLength !== undefined) {
    const nextLength = countHtml(html)
    if (nextLength > props.maxLength && nextLength > characterCount.value) {
      sourceView.sourceHtml.value = lastHtml
      return
    }
    characterCount.value = nextLength
  }
  lastHtml = html.trim()
  emit('update:modelValue', lastHtml)
})

watch(
  () => props.disabled,
  (disabled) => editor.value?.setEditable(!disabled, false),
)

onBeforeUnmount(() => {
  if (trimTimer) clearTimeout(trimTimer)
  editor.value?.destroy()
})

defineExpose({ focus: () => editor.value?.commands.focus() })
</script>

<style scoped>
.inq-editor-count {
  padding: 4px 10px;
  color: #586474;
  font-size: 12px;
  text-align: right;
}
</style>
