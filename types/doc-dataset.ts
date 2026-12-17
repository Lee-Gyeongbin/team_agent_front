// 청킹 방식 (TB_DS.CHUNK_MODE_CD)
export const CHUNK_MODE = {
  /** 문서별 프로파일 청킹 (기본) */
  PROFILE: 'PROFILE',
  /** LLM 청킹 — LLM 이 묶을 범위를 정하고 코드가 청크를 만든다 */
  LLM: 'LLM',
} as const
export type ChunkMode = (typeof CHUNK_MODE)[keyof typeof CHUNK_MODE]

/** LLM 청킹 선택 가능 여부 — RAG 구현 전까지 false (백엔드 DatasetServiceImpl.LLM_CHUNK_ENABLED 와 같이 바꾼다) */
export const LLM_CHUNK_ENABLED = false

// 문서 데이터셋
export interface DocDataset {
  datasetId: string
  dsNm: string
  description: string
  version: string
  datasetBuildStatusCd: string
  useYn: string
  modifyDt: string
  // 통계
  chunkCnt: number
  docCnt: number
  urlCnt: number
  srchQual: number
  // 메타
  embedModelNm: string
  vectorDbNm: string
  chunkSize: number
  chunkOverlap: number
  minChunkSz: number
  chunkAlgoNm: string
  hdrInclNm: string
  /** 청킹 방식 — PROFILE / LLM */
  chunkModeCd: string
}

// 데이터셋 단건 상세
export interface DocDatasetDetail {
  datasetId: string
  dsNm: string
  description: string
  version: string
  chunkAlgoCd: string
  /** 청킹 방식 — PROFILE / LLM */
  chunkModeCd: string
  chunkSize: number
  chunkOverlap: number
  minChunkSz: number
  datasetBuildStatusCd: string
  embedModelCd: string
  vectorDbCd: string
  chunkCnt: number
  srchQual: number
  useYn: string
  modifyDt: string
  lowercaseYn: string
  wspNormYn: string
  specChrRmYn: string
  singleCellText: string
  llmCd?: string
  chunkOptJson?: string | Record<string, unknown> | null
}

export interface CategoryItem {
  categoryId: string
  categoryName: string
  parnCatId?: string
  catLvl?: number
  sortOrd?: number
  createDt?: string
}

export interface DocDatasetSelectedDoc {
  fileSize?: number
  docFileId: string
  docTitle?: string
  fileName?: string
  categoryId?: string
  categoryName?: string
  author?: string
  secLvl?: string
  content?: string
  keywords?: string
  refUrl?: string
  fileCount?: number
  useYn?: string
  createDt?: string
  modifyDt?: string
}

export interface DocDatasetSelectedUrl {
  categoryId?: string
  urlId: string
  urlName: string
  urlAddr: string
  /** URL별 연결 docFileId 목록 (콤마 구분) — 데이터셋 구축 시 add/delete 파라미터 산출용 */
  docFileIds?: string
}

// 데이터셋-파일 매핑 목록 아이템
export interface DocFileIdItem {
  datasetId: string
  docFileId: string
}

// 데이터셋-URL 매핑 목록 아이템
export interface UrlIdItem {
  datasetId: string
  urlId: string
}

export interface DocDatasetSelectResponse {
  data?: DocDatasetDetail
  // 데이터셋 매핑 문서/URL (edit 시 selectedDocFileIds/selectedUrlIds 세팅용)
  dsDocList?: DocFileIdItem[]
  dsUrlList?: UrlIdItem[]
}

export interface DocDatasetSourceListResponse {
  categoryList?: CategoryItem[]
  docList?: DocDatasetSelectedDoc[]
  urlList?: DocDatasetSelectedUrl[]
}

// 데이터셋 저장 요청
export interface DocDatasetSavePayload {
  datasetId?: string
  dsNm: string
  description: string
  version: string
  datasetBuildStatusCd: string
  embedModelCd: string
  vectorDbCd: string
  chunkCnt: number
  srchQual: number
  useYn: string
  lowercaseYn: string
  wspNormYn: string
  specChrRmYn: string
  singleCellText: string
  promptId: string
  llmCd: string
  // 청킹 값(chunkAlgoCd 등)은 보내지 않는다 — 서버가 기본 청킹 프로파일 또는 기존 값으로 결정 (DatasetServiceImpl.applyChunkSetting)
  /** 청킹 방식 — 서버가 LLM 은 준비 중이면 거부한다 (DatasetServiceImpl.applyChunkMode) */
  chunkModeCd: ChunkMode
  docFileIdList: DocFileIdItem[]
  urlIdList: UrlIdItem[]
}

// 생성 폼
export interface DocDatasetForm {
  // 기본 정보
  name: string
  description: string
  version: string
  // 데이터 소스
  useDocument: boolean
  selectedDocFileIds: string[]
  useUrl: boolean
  selectedUrlIds: string[]
  // 청킹 — 방식(문서별 프로파일 / LLM)을 고른다. 수정 시 전체 재구축 여부도 고른다
  chunkMode: ChunkMode
  /** 저장 후 전체 재구축(init) — 모든 문서를 현재 청킹 프로파일로 다시 자른다 */
  forceRebuild: boolean
  // 텍스트 전처리 옵션
  useLowercasing: boolean
  useWhitespaceNorm: boolean
  useSpecialCharRemoval: boolean
  useSingleCellText: boolean
  // RAG용 시스템 프롬프트
  promptId: string
  // LLM (코드 RG000011)
  llmCd: string
  // 임베딩 및 벡터DB
  embeddingModel: string
  vectorDb: string
}

// 변경이력
export interface DocDatasetHistory {
  histId: string
  datasetId: string
  verNo: string
  chgContent: string
  delYn: string
  createUserId: string
  createDt: string
  modifyUserId: string
  modifyDt: string
}

// 검색 테스트 결과
export interface DocDatasetSearchResult {
  chunkId: string
  content: string
  source: string
  page: number
  similarity: number
}

export interface DocDatasetSearchSummary {
  totalChunks: number
  avgSimilarity: number
}

// 요약 통계
export interface DocDatasetSummary {
  totalDatasetCount: number // 전체 데이터셋
  activeDatasetCount: number // 활성
  inactiveDatasetCount: number // 비활성
  totalVectorCount: number // 벡터 인덱스 수
  avgSearchQuality: number // 평균 검색 품질 (%)
  totalSourceCount: number // 총 소스 수
  totalDocCount: number // 문서 수
  totalUrlCount: number // URL 수
}

export interface Prompt {
  promptId: string
  promptName: string
}
