/**
 * 청킹 프로파일 (ChunkProfileController /chunkProfile)
 *
 * ⚠ 백엔드는 응답의 null 을 "" 로 직렬화한다 — 빈 값 판정은 `??` 가 아니라 truthy 로 한다.
 *   예) 문서 chunkProfId 가 "" 이면 '아직 판정 안 됨(미배정)'
 */

/** 프로파일 문자 — 프로파일러 판정값과 1:1 */
export type ChunkProfCd = 'T' | 'F' | 'D' | 'S' | 'N'

/** API 공통 응답 (makeSuccessJsonData / makeFailJsonData) */
export interface ChunkProfileResult<T = undefined> {
  result: 'SUCCESS' | 'FAIL'
  msg?: string
  data?: T
  dataList?: T
}

/** TB_CHUNK_PROF */
export interface ChunkProfile {
  profId: string
  profCd: ChunkProfCd
  profNm: string
  description: string
  ruleKey: string
  ruleDesc: string
  chunkAlgoCd: string
  chunkAlgoNm: string
  chunkOptJson: string
  chunkOptDesc: string
  chunkSize: number
  chunkMinSize: number
  chunkOverlap: number
  recChunkSize: number
  recChunkMinSize: number
  recChunkOverlap: number
  recBasisDesc: string
  defaultYn: 'Y' | 'N'
  useYn: 'Y' | 'N'
  sortOrd: number
  sizeModifyDt: string
  reindexReqDt: string
  /** 크기를 바꾼 뒤 아직 재색인 요청을 안 했으면 Y */
  reindexNeededYn: 'Y' | 'N'
  modifyDt: string
  modifyUserNm: string
  /** 배정된 문서 수 (파일 문서만) */
  docCnt: number
}

/** 상단 통계 */
export interface ChunkProfileSummary {
  activeProfCnt: number
  assignedDocCnt: number
  unassignedDocCnt: number
  manualDocCnt: number
  /** 아직 프로파일 방식으로 전환되지 않은 데이터셋 수 */
  legacyDsCnt: number
  lastModifyDt: string
  lastModifyUserNm: string
}

/** 저장 요청 — 크기 3개·사용 여부만 반영된다 */
export interface ChunkProfileSavePayload {
  profId: string
  chunkSize?: number
  chunkMinSize?: number
  chunkOverlap?: number
  useYn?: 'Y' | 'N'
}

export interface ChunkProfileOrderItem {
  profId: string
  sortOrd: number
}

/** 재색인 대상 데이터셋 (프로파일 방식 'Y' 만) */
export interface ChunkProfileReindexDataset {
  datasetId: string
  dsNm: string
  targetDocCnt: number
}

export interface ChunkProfileReindexImpact {
  targetDocCnt: number
  totalDocCnt: number
  manualDocCnt: number
  /** 프로파일별 대상 문서 수 */
  dataList: Pick<ChunkProfile, 'profId' | 'profCd' | 'profNm' | 'defaultYn' | 'docCnt'>[]
  datasetList: ChunkProfileReindexDataset[]
}

/** 문서 배정 근거 */
export interface ChunkProfileDocMetric {
  docFileId: string
  fileName: string
  fileType: string
  chunkProfId: string
  profCd: ChunkProfCd | ''
  profNm: string
  profAssignTp: 'AUTO' | 'MANUAL'
  profAssignDt: string
  profAssignUserNm: string
  profAssignRsn: string
  /** 프로파일러 판정값. 측정 기록이 없으면 "" */
  autoProfCd: ChunkProfCd | ''
  ruleKey: string
  profilerVer: string
  pages: number | ''
  scannedPages: number | ''
  tableAreaPct: number | ''
  mathPer1kw: number | ''
  imgAreaPct: number | ''
  shallPer1kw: number | ''
  hangulPct: number | ''
  measureErr: string
  measureDt: string
}

/** 수동 배정 / 되돌리기 결과 */
export interface ChunkProfileAssignResult {
  /** 프로파일이 실제로 바뀌었는지 */
  changed: boolean
  /** 다시 구축해야 반영되는 프로파일 방식 데이터셋 ID */
  datasetIdList: string[]
}

/** 데이터셋 모달 — 선택 문서의 프로파일 분포. profId 가 "" 인 행 = 미배정 */
export interface ChunkProfileDist {
  profId: string
  profCd: ChunkProfCd | ''
  profNm: string
  chunkSize: number | ''
  chunkOverlap: number | ''
  docCnt: number
}

/**
 * 미배정 문서 판정 ('판정 실행' 모달) 한 행.
 * 목록 조회 때는 문서 정보만 오고 결과 필드는 "" — 판정 후 채워진다.
 */
export interface ChunkProfileDocJudge {
  docFileId: string
  fileName: string
  fileType: string
  profCd: ChunkProfCd | ''
  profNm: string
  /** 배정을 결정한 지표 키. 기본 프로파일로 간 경우 "" */
  ruleKey: string
  /** 배정을 결정한 지표 값 */
  ruleValue: number | ''
  /** 지표를 실제로 쟀는지 — N 이면 PDF 외 형식·측정 실패 */
  measuredYn: 'Y' | 'N' | ''
  measureErr: string
  savedYn: 'Y' | 'N' | ''
}

/** 판정 실행 결과 */
export interface ChunkProfileDocJudgeRun {
  resultList: ChunkProfileDocJudge[]
  /** 실행 후에도 남은 미배정 문서 수 */
  remainCnt: number
}

/** 판정 지표 표시 — RULE_KEY → 라벨·단위 (RAG doc_profiler THRESHOLD 키와 같다) */
export const CHUNK_PROFILE_METRIC_LABELS: Record<string, { label: string; unit: string }> = {
  table_area_pct: { label: '표 면적', unit: '%' },
  math_per_1kw: { label: '수식기호', unit: '' },
  img_area_pct: { label: '이미지 면적', unit: '%' },
  shall_per_1kw: { label: 'shall 밀도', unit: '' },
}

/**
 * 판정 실행 한 번에 처리하는 최대 건수.
 * ⚠ 백엔드 ChunkProfileServiceImpl.JUDGE_BATCH_MAX 와 같아야 한다.
 */
export const CHUNK_PROFILE_JUDGE_BATCH_MAX = 30

/**
 * 청크 크기 허용 범위.
 * ⚠ 백엔드 ChunkProfileServiceImpl 의 CHUNK_*_MIN/MAX 와 값이 같아야 한다.
 */
export const CHUNK_PROFILE_SIZE_LIMITS = {
  chunkSize: { min: 400, max: 2000 },
  chunkMinSize: { min: 50, max: 600 },
  chunkOverlap: { min: 0, max: 400 },
} as const

/** 문서 저장소 필터 — 프로파일 ID 외 특수값 */
export const CHUNK_PROFILE_FILTER = {
  ALL: '',
  UNASSIGNED: 'UNASSIGNED',
  MANUAL: 'MANUAL',
} as const

/** 청킹 프로파일 메뉴 경로 (TB_MENU.SRC_PATH) — 권한 판정·이동에 쓴다 */
export const CHUNK_PROFILE_MENU_PATH = '/chunk-profile'
