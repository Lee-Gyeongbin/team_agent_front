import { marked } from 'marked'
import { sanitizeMyDocPreviewHtml } from '~/utils/myDocuments/myDocPreviewUtil'
import type { InqAnsr, InqCodeItem, InqResponse, InqRow } from '~/types/inq'
import { INQ_STATUS_FLAG_VARIANT } from '~/types/inq'

/** 목록 제목 표시 최대 글자 수 */
const INQ_TITLE_LABEL_MAX_LENGTH = 50

// Stored Markdown answers remain readable after adding TipTap HTML.
export const INQ_ANSWER_HTML_PREFIX = '<!-- inq-answer:html -->'

export const isInqAnswerHtml = (content: string) => content.startsWith(INQ_ANSWER_HTML_PREFIX)

export const toInqAnswerHtml = (content: string) =>
  sanitizeMyDocPreviewHtml(
    isInqAnswerHtml(content)
      ? content.slice(INQ_ANSWER_HTML_PREFIX.length)
      : marked.parse(content, { async: false, breaks: true }),
  )

/** 응답이 successYn=false 이면 returnMsg 로 에러를 던진다 */
export const assertInqOk = <T extends InqResponse>(res: T): T => {
  if (!res.successYn) throw new Error(res.returnMsg || '요청에 실패했습니다.')
  return res
}

/** 공통코드 목록 → 선택 옵션 */
export const toInqOptions = (codes: InqCodeItem[]) => codes.map((c) => ({ label: c.codeNm, value: c.codeId }))

/** 목록 번호 — 전체 건수 기준 내림차순 (현재 페이지 목록에 없는 행은 '-') */
export const getInqOrderNo = (
  list: InqRow[],
  row: InqRow,
  totalCount: number,
  currentPage: number,
  pageSize: number,
) => {
  const idx = list.findIndex((r) => r.inqId === row.inqId)
  return idx < 0 ? '-' : String(totalCount - (currentPage - 1) * pageSize - idx)
}

/** 목록 제목 — 에이전트 문의는 [에이전트명] 접두, 최대 글자 수 초과는 말줄임 */
export const getInqTitleLabel = (row: InqRow) => {
  const agent = row.agentNm ? `[${row.agentNm}] ` : ''
  const text = `${agent}${String(row.title ?? '').trim()}`
  return text.length <= INQ_TITLE_LABEL_MAX_LENGTH ? text : `${text.slice(0, INQ_TITLE_LABEL_MAX_LENGTH)}...`
}

/** 처리상태 배지 구분값 → 배지 색 */
export const getInqStatusVariant = (statusFlag?: string | null) =>
  INQ_STATUS_FLAG_VARIANT[statusFlag ?? ''] ?? 'default'

/** 'YYYY-MM-DD HH:mm:ss' → 'YYYY-MM-DD' */
export const toInqDateOnly = (value?: string | null) => String(value ?? '').slice(0, 10)

/** Error 메시지가 있으면 그대로, 없으면 fallback */
export const getInqErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback

/** 답변 목록을 부모 → 자식 순서의 트리 순서로 정렬 */
export const orderInqAnswers = (answers: InqAnsr[]): InqAnsr[] => {
  const out: InqAnsr[] = []
  const walk = (upAnsrId: string | null) => {
    answers
      .filter((a) => (a.upAnsrId ?? null) === upAnsrId)
      .forEach((a) => {
        out.push(a)
        walk(a.ansrId)
      })
  }
  walk(null)
  return out
}

/**
 * 글자를 입력하는 키인지 — 글자수 한도에서 keydown 단계에 막기 위함
 * 한글 IME 첫 키는 key 'Process' / keyCode 229 로 들어온다. 단축키(Ctrl·Cmd·Alt 조합)·이동·삭제 키는 제외
 */
export const isTextInsertKey = (event: KeyboardEvent) =>
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  (event.key.length === 1 || event.key === 'Enter' || event.key === 'Process' || event.keyCode === 229)

/**
 * 한도에 도달한 입력창에서 글자 입력 키를 막는다 (조합 중인 키는 건드리지 않음 — 조합 중 개입하면 IME가 마지막 글자를 덮어씀)
 * IME 키는 preventDefault만으로는 조합이 시작될 수 있어, 해당 키를 누르는 동안 입력창을 잠깐 편집 불가로 만든다
 * @returns 막았으면 true
 */
export const blockInsertKeyAtLimit = (event: KeyboardEvent, el: HTMLElement, lock: (locked: boolean) => void) => {
  if (event.isComposing || !isTextInsertKey(event)) return false
  event.preventDefault()
  if (event.key === 'Process' || event.keyCode === 229) {
    lock(true)
    const unlock = () => {
      lock(false)
      el.removeEventListener('keyup', unlock)
    }
    el.addEventListener('keyup', unlock)
    setTimeout(unlock, 300)
  }
  return true
}

/** 댓글·답글 미리보기 글자수 — 이보다 길면 앞부분만 보여 주고 '자세히 보기'로 전체 표시 */
export const INQ_COMMENT_PREVIEW_LENGTH = 500

export type InqCommentPreview = { full: string; preview: string; isLong: boolean }

/** 글자 단위로 limit까지 자른다 (이모지 등 서로게이트 쌍을 쪼개지 않음) */
export const toTextPreview = (text: string, limit = INQ_COMMENT_PREVIEW_LENGTH): InqCommentPreview => {
  const chars = Array.from(text)
  const isLong = chars.length > limit
  return { full: text, preview: isLong ? `${chars.slice(0, limit).join('')}…` : text, isLong }
}

/**
 * HTML의 글자(태그 제외)를 limit까지만 남긴다 — 태그 구조는 유지하고, 잘린 지점 뒤의 노드(문단·표·이미지 등)는 버린다
 * 멘션 하이라이트(highlightInqMentions)는 자른 뒤에 적용한다
 */
export const toHtmlPreview = (html: string, limit = INQ_COMMENT_PREVIEW_LENGTH): InqCommentPreview => {
  if (!import.meta.client) return { full: html, preview: html, isLong: false }
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT)
  let remaining = limit
  let cutNode: Node | null = null
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const chars = Array.from(node.data)
    if (chars.length <= remaining) {
      remaining -= chars.length
      continue
    }
    node.data = `${chars.slice(0, remaining).join('')}…`
    cutNode = node
    break
  }
  if (!cutNode) return { full: html, preview: html, isLong: false }
  // 잘린 글자 노드부터 위로 올라가며, 각 단계의 뒤쪽 형제 노드를 모두 지운다
  for (let node: Node | null = cutNode; node && node !== body; node = node.parentNode) {
    while (node.nextSibling) node.nextSibling.remove()
  }
  return { full: html, preview: body.innerHTML, isLong: true }
}

/**
 * 상세보기 본문 휠 — 본문에 스크롤이 있을 때만, 끝에 닿은 방향의 휠이 바깥 패널로 넘어가지 않게 막는다
 * (CSS overscroll-behavior는 스크롤할 내용이 없는 본문에서도 휠을 막아 패널이 안 움직이므로 쓰지 않음)
 */
export const containDetailBodyWheel = (event: WheelEvent) => {
  const el = event.currentTarget as HTMLElement
  if (el.scrollHeight <= el.clientHeight + 1) return
  const atTop = el.scrollTop <= 0
  const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1
  if ((event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom)) event.preventDefault()
}

/**
 * 멘션 텍스트 — 멘션 상자에서 고르면 `@이름(아이디)` 형태로, 전체 멘션은 `@all`로 들어간다
 * 줄 처음이나 공백 뒤의 @만 멘션으로 본다 (이메일 주소 등 제외), @all은 뒤가 공백·줄 끝일 때만 (@allen 등 제외)
 */
const INQ_MENTION_PATTERN = /(?<=^|\s)(?:@[^@()\n]{1,40}?\([\w.-]+\)|@all(?=\s|$))/g

// Preserve an inactive @ in stored text without changing its visible spelling.
const INACTIVE_MENTION_PREFIX = '\u2060@'

export const preserveInactiveInqMentions = (text: string, activeStarts: ReadonlySet<number>) =>
  text.replace(INQ_MENTION_PATTERN, (mention: string, start: number) =>
    activeStarts.has(start) ? mention : `\u2060${mention}`,
  )

/** 글자를 멘션/일반 구간으로 나눈다 — 입력창 하이라이트용 */
export const splitInqMentions = (text: string) => {
  const parts: { text: string; isMention: boolean }[] = []
  let last = 0
  for (const match of text.matchAll(INQ_MENTION_PATTERN)) {
    const index = match.index ?? 0
    if (index > last) parts.push({ text: text.slice(last, index).replaceAll(INACTIVE_MENTION_PREFIX, '@'), isMention: false })
    parts.push({ text: match[0], isMention: true })
    last = index + match[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last).replaceAll(INACTIVE_MENTION_PREFIX, '@'), isMention: false })
  return parts
}

/** 화면 표시용 HTML 안의 멘션 텍스트를 <span class="inq-mention">으로 감싼다 (sanitize 이후 호출 — 글자 노드만 바꿈) */
export const highlightInqMentions = (html: string) => {
  if (!import.meta.client || !html.includes('@')) return html
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text)
  textNodes.forEach((node) => {
    const parts = splitInqMentions(node.data)
    if (!parts.some((part) => part.isMention) && !node.data.includes(INACTIVE_MENTION_PREFIX)) return
    node.replaceWith(
      ...parts.map((part) => {
        if (!part.isMention) return document.createTextNode(part.text)
        const mention = document.createElement('span')
        mention.className = 'inq-mention'
        mention.textContent = part.text
        return mention
      }),
    )
  })
  return body.innerHTML
}

/** textarea 글자 배치에 영향을 주는 스타일 — 캐럿 위치 계산용 복제 요소에 그대로 옮긴다 */
const TEXTAREA_MIRROR_STYLES = [
  'boxSizing',
  'width',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStyle',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'fontStyle',
  'fontVariant',
  'fontWeight',
  'fontStretch',
  'fontSize',
  'fontFamily',
  'lineHeight',
  'letterSpacing',
  'wordSpacing',
  'textIndent',
  'textTransform',
  'tabSize',
] as const

/**
 * textarea 안 특정 글자의 화면 위치 (textarea 테두리 바깥 좌상단 기준, 스크롤 반영)
 * textarea는 캐럿 좌표를 주지 않으므로 같은 스타일의 div에 글자를 그대로 배치해 측정한다
 */
/** textarea와 같은 글자 배치가 되도록 스타일을 옮긴다 (캐럿 측정용 복제 요소, 멘션 하이라이트 배경 레이어) */
export const copyTextareaTextStyles = (textarea: HTMLTextAreaElement, target: HTMLElement) => {
  const style = getComputedStyle(textarea)
  TEXTAREA_MIRROR_STYLES.forEach((name) => {
    target.style[name] = style[name]
  })
  return style
}

export const getTextareaCaretRect = (textarea: HTMLTextAreaElement, index: number) => {
  const mirror = document.createElement('div')
  const style = copyTextareaTextStyles(textarea, mirror)
  Object.assign(mirror.style, {
    position: 'absolute',
    top: '0',
    left: '-9999px',
    visibility: 'hidden',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
    // 세로 스크롤바가 있으면 글자 줄바꿈 폭이 줄어드므로 같은 조건으로 맞춘다
    overflowY: textarea.scrollHeight > textarea.clientHeight ? 'scroll' : 'hidden',
  })
  mirror.textContent = textarea.value.slice(0, index)
  const marker = document.createElement('span')
  marker.textContent = textarea.value.slice(index, index + 1) || '.'
  mirror.appendChild(marker)
  document.body.appendChild(mirror)
  const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2
  const rect = {
    top: marker.offsetTop + parseFloat(style.borderTopWidth) - textarea.scrollTop,
    left: marker.offsetLeft + parseFloat(style.borderLeftWidth) - textarea.scrollLeft,
    height: lineHeight,
  }
  mirror.remove()
  return rect
}

/** 하위 답글 수 */
export const countInqDescendants = (answers: InqAnsr[], ansrId: string): number =>
  answers
    .filter((a) => a.upAnsrId === ansrId)
    .reduce((sum, child) => sum + 1 + countInqDescendants(answers, child.ansrId), 0)
