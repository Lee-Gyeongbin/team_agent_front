import type { ChunkProfCd } from '~/types/chunk-profile'

/** 카테고리 한 행 (selectCategoryList WITH RECURSIVE 결과 — 평면 리스트, SORT_PATH 순) */
export interface CategoryItem {
  categoryId: string
  categoryName: string
  /** 루트는 null 또는 빈 문자열 */
  parnCatId: string | null
  catLvl: string
  sortOrd: string
  sortPath: string
  depth: string
}

/** 화면용 트리 노드 (API 행 + 자식·펼침 상태) */
export interface CategoryTreeItem extends CategoryItem {
  children?: CategoryTreeItem[]
  expanded?: boolean
}

/** 카테고리 정렬 순서·부모 일괄 업데이트 요청 항목 */
export interface CategoryOrderSortItem {
  categoryId: string
  categoryName: string
  parnCatId: string | null
  sortOrd: number
}

/** 첨부 파일 항목 (UiFileUpload 등 공통 UI에서 사용) */
export interface FileItem {
  docFileId: string
  fileName: string
  filePath: string
  fileSize: string
  fileType: string
  useYn?: string
}

/** 파일 저장소 목록/저장 — TB_DOC_FILE 행 */
export interface FileLibraryItem {
  docFileId: string
  fileName: string
  filePath: string
  fileSize: string
  fileType: string
  categoryId?: string
  categoryName?: string
  secLvl?: string
  docTitle?: string
  docLang?: string
  docDesc?: string
  keywords?: string
  docSrc?: string
  activeDsCnt?: number
  createDt?: string
  useYn?: string
  dsNm?: string
  /** 연결 데이터셋 ID (쉼표 구분) */
  dsIds?: string
  /** 청킹 프로파일 배정 — 백엔드가 null 을 "" 로 보내므로 "" = 아직 판정 안 됨(미배정) */
  chunkProfId?: string
  /** 프로파일 문자 (T/F/D/S/N) */
  profCd?: ChunkProfCd | ''
  profNm?: string
  /** 배정 방식 AUTO / MANUAL */
  profAssignTp?: 'AUTO' | 'MANUAL' | ''
  /** 측정 실패·미지원 형식 사유 */
  profMeasureErr?: string
}

/** saveFileLibrary (Presigned 후 메타 저장) */
export interface FileLibrarySavePayload {
  fileName: string
  filePath: string
  fileSize: string
  fileType: string
  categoryId: string
  secLvl?: string
  docTitle?: string
  docLang?: string
  docDesc?: string
  keywords?: string
  docSrc?: string
}

/** 데이터셋 메뉴 경로 — 등록 모달의 데이터셋 선택은 이 메뉴의 기능 권한자만 */
/** 등록 모달 — 파일을 연결할 데이터셋 선택지 (/dataset/selectDatasetList.do 응답 일부) */
export interface DatasetLinkItem {
  datasetId: string
  dsNm: string
  useYn: string
  /** 001 대기 / 002 구축 중 / 003 구축 완료 / 005 재구축 필요 */
  datasetBuildStatusCd: string
  /** 청킹 방식 (TB_DS.CHUNK_MODE_CD) — PROFILE / LLM. 백엔드는 null 을 "" 로 보낸다 */
  chunkModeCd: string
}

/** 파일 등록·수정 모달의 데이터셋 선택지 (선택칸 label·value + 선택한 데이터셋 칩 표시용) */
export interface DatasetLinkOption {
  label: string
  value: string
  dsNm: string
  /** 청킹 방식 표시 — '프로파일' / 'LLM' */
  chunkLabel: string
  /** 구축 완료(003)라 저장 즉시 추가 구축되는지 — 아니면 연결만 */
  isBuilt: boolean
}

export const DOC_DATASET_MENU_PATH = '/doc-dataset'

/** URL 항목 (TB_CNT_URL) */
export interface UrlItem {
  urlId: string
  urlName: string
  urlAddr: string
  categoryId: string | null
  categoryName?: string
  /** 수집 주기: DAILY / WEEKLY / MANUAL */
  crawlIntvl: string
  crawlDpth: number
  /** 사용 여부: Y / N */
  useYn: string
  lastCrawlDt: string | null
  urlCrawlStatusCd?: string | null
  /** 이 URL을 사용하는 데이터셋 수 (TB_DS_URL JOIN) */
  activeDsCnt?: number
  /** 이 URL을 사용하는 데이터셋명 목록 (콤마 구분) */
  dsNm?: string
  createDt?: string
  modifyDt?: string
}
