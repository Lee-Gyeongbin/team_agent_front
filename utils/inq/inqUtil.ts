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

/** 하위 답글 수 */
export const countInqDescendants = (answers: InqAnsr[], ansrId: string): number =>
  answers
    .filter((a) => a.upAnsrId === ansrId)
    .reduce((sum, child) => sum + 1 + countInqDescendants(answers, child.ansrId), 0)
