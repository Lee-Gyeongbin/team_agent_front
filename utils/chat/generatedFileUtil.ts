import type { ChatGeneratedFile } from '~/types/chat'
import { formatDateTimeDisplay } from '~/utils/global/dateUtil'
import { downloadBlobAsFile } from '~/utils/global/fileDownloadUtil'

const GENERATED_FILE_DOWNLOAD_FAIL_MSG = '파일을 다운로드할 수 없습니다.'

/**
 * 생성 파일 JSON({"files":[{filename, mime_type, download_url, expires_at}]})을 화면용 목록으로 변환한다.
 * 스트리밍(answer_file 누적)과 이력(DB 저장분)에서 같이 쓴다.
 * malformed JSON은 조용히 무시(undefined 반환)해서 답변 렌더를 방해하지 않는다.
 */
export const parseGeneratedFiles = (raw: string | undefined): ChatGeneratedFile[] | undefined => {
  if (typeof raw !== 'string' || raw.trim().length === 0) return undefined
  try {
    const parsed = JSON.parse(raw) as {
      files?: { filename?: string; download_url?: string; expires_at?: string }[]
    }
    if (!Array.isArray(parsed.files)) return undefined
    return parsed.files
      .map((it) => {
        const fileName = String(it?.filename ?? '').trim()
        if (fileName.length === 0) return undefined
        const downloadUrl = String(it?.download_url ?? '').trim()
        const expiresAt = String(it?.expires_at ?? '').trim()
        return {
          fileName,
          ...(downloadUrl.length > 0 ? { downloadUrl } : {}),
          ...(expiresAt.length > 0 ? { expiresAt } : {}),
        }
      })
      .filter((it): it is NonNullable<typeof it> => it !== undefined)
  } catch {
    return undefined
  }
}

/**
 * 다운로드 만료 여부.
 * 다운로드 경로가 없는 항목(이 기능 적용 전에 저장된 이력 등)은 항상 만료로 본다.
 * expires_at을 해석하지 못하면 만료로 단정하지 않고 서버(410) 판단에 맡긴다.
 * 호출 시점의 현재 시각으로 판정하며 별도 타이머는 두지 않는다 (화면이 다시 그려질 때 반영).
 */
export const isGeneratedFileExpired = (file: ChatGeneratedFile): boolean => {
  if (!file.downloadUrl) return true
  const expiresMs = Date.parse(file.expiresAt ?? '')
  return Number.isNaN(expiresMs) ? false : Date.now() >= expiresMs
}

/** 확장자를 뗀 파일명 — 확장자가 없거나 점으로 시작하는 이름은 그대로 */
export const getGeneratedFileBaseName = (fileName: string): string => {
  const dotIdx = fileName.lastIndexOf('.')
  return dotIdx > 0 && dotIdx < fileName.length - 1 ? fileName.slice(0, dotIdx) : fileName
}

/** 파일명 뒤 확장자(점 포함, 없으면 빈 문자열) — 긴 이름을 줄여도 확장자는 남기기 위해 따로 그린다 */
export const getGeneratedFileExtSuffix = (fileName: string): string =>
  fileName.slice(getGeneratedFileBaseName(fileName).length)

/** 행 보조 문구 — "YYYY.MM.DD HH:mm까지 다운로드 가능" (만료 여부는 행의 "만료됨" 배지로 구분) */
export const getGeneratedFileMeta = (file: ChatGeneratedFile): string => {
  const expiresText = formatDateTimeDisplay(file.expiresAt ?? '')
  return expiresText ? `${expiresText}까지 다운로드 가능` : ''
}

/**
 * 생성 파일을 백엔드 경유로 내려받는다.
 * 만료 등 실패 시 파일 대신 JSON({successYn:false, returnMsg})이 내려오므로 returnMsg로 Error를 던진다.
 */
export const downloadGeneratedFile = async (file: ChatGeneratedFile): Promise<void> => {
  if (!file.downloadUrl) throw new Error(GENERATED_FILE_DOWNLOAD_FAIL_MSG)
  const { postBlob } = useApi()
  const blob = await postBlob('/ai/chatbot/downloadGeneratedFile.do', { downloadUrl: file.downloadUrl })
  if (blob.type.includes('application/json')) {
    const result = JSON.parse(await blob.text()) as { returnMsg?: string }
    throw new Error(result.returnMsg || GENERATED_FILE_DOWNLOAD_FAIL_MSG)
  }
  downloadBlobAsFile(blob, file.fileName)
}
