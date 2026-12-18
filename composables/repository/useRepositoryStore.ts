import { useRepositoryApi } from '~/composables/repository/useRepositoryApi'
import { useChunkProfileApi } from '~/composables/chunk-profile/useChunkProfileApi'
import type { ChunkProfile, ChunkProfileSummary } from '~/types/chunk-profile'
import type { CodeItem } from '~/types/codes'
import { CHUNK_MODE } from '~/types/doc-dataset'
import type { DatasetLinkOption, FileLibraryItem, FileLibrarySavePayload, UrlItem } from '~/types/repository'
const { handleUploadByPresignedUrl, onDownloadFile } = useFileStore()
const {
  fetchUrlList,
  fetchSaveUrl,
  fetchUpdateUrl,
  fetchDeleteUrl,
  fetchToggleUrlStatus,
  fetchBatchScraping,
  fetchSelectedScraping,
  fetchSaveDocumentFile,
  fetchSelectDocFileLibraryList,
  fetchSaveFileLibraryBatch,
  fetchDatasetLinkList,
  fetchUpdateFileLibrary,
  fetchSaveUseYnN,
  fetchDeleteFileLibrary,
} = useRepositoryApi()
const { fetchChunkProfileList, fetchChunkProfileSummary } = useChunkProfileApi()
const isLoading = ref(false)

/** 저장소 페이지 활성 탭 — useCategoryStore와 공유 */
const activeRepositoryTab = ref<'file' | 'url'>('file')

const secLvlOptions = ref<{ label: string; value: string }[]>([])

/** 등록 모달 — 연결할 데이터셋 선택지 (사용 중이고 구축 중이 아닌 것만) */
const datasetLinkOptions = ref<DatasetLinkOption[]>([])

// ===== 파일 라이브러리 (파일 관리 탭) =====
const fileSearchKeyword = ref('')
const fileSelectedCategoryId = ref('')
const fileLibraryList = ref<FileLibraryItem[]>([])
const fileTotalCount = ref(0)
const fileCurrentPage = ref(1)
const filePageSize = ref(10)
const fileUseYn = ref<'Y' | 'N'>('Y')
const fileLibraryLoading = ref(false)
const fileLibraryError = ref('')

// ===== 청킹 프로파일 (파일 관리 탭 필터 칩·열) =====
/** 필터 — '' 전체 / 프로파일 ID / 'UNASSIGNED' / 'MANUAL' (CHUNK_PROFILE_FILTER) */
const fileChunkProfFilter = ref('')
/** 칩용 프로파일 목록 (docCnt 포함) */
const chunkProfileList = ref<ChunkProfile[]>([])
/** 칩용 미배정·수동 배정 건수 */
const chunkProfileSummary = ref<ChunkProfileSummary | null>(null)

// ===== URL 상태 =====
const urlList = ref<UrlItem[]>([])
const urlTotalCount = ref(0)
const urlSearchKeyword = ref('')
const urlStatusFilter = ref('all')
const urlCategoryFilter = ref('all')
const urlCurrentPage = ref(1)
const urlPageSize = 10

// ===== 파일 라이브러리 액션 =====
const handleSelectFileLibraryList = async () => {
  fileLibraryLoading.value = true
  fileLibraryError.value = ''
  try {
    const res = await fetchSelectDocFileLibraryList({
      categoryId: fileSelectedCategoryId.value || undefined,
      findContent: fileSearchKeyword.value || undefined,
      useYn: fileUseYn.value,
      page: fileCurrentPage.value,
      pageSize: filePageSize.value,
      urlIdNotNull: activeRepositoryTab.value === 'url' ? true : undefined,
      // 프로파일 필터는 파일 탭에서만 쓴다 (URL 수집 문서는 판정 대상 아님)
      searchChunkProfId: activeRepositoryTab.value === 'file' ? fileChunkProfFilter.value || undefined : undefined,
    })
    fileLibraryList.value = res.dataList ?? []
    fileTotalCount.value = res.totalCnt ?? 0
  } catch (e) {
    fileLibraryError.value = e instanceof Error ? e.message : '파일 목록을 불러오지 못했습니다.'
    fileLibraryList.value = []
    fileTotalCount.value = 0
  } finally {
    fileLibraryLoading.value = false
  }
}

/**
 * 필터 칩에 쓸 프로파일 목록·건수 조회.
 * 호출 전에 화면에서 '/chunk-profile' 조회 권한을 확인한다 (권한이 없으면 API가 403).
 */
const handleSelectChunkProfileFilterInfo = async () => {
  try {
    const [listRes, summaryRes] = await Promise.all([fetchChunkProfileList(), fetchChunkProfileSummary()])
    chunkProfileList.value = Array.isArray(listRes.dataList) ? listRes.dataList : []
    chunkProfileSummary.value = summaryRes.data || null
  } catch {
    chunkProfileList.value = []
    chunkProfileSummary.value = null
  }
}

/** 프로파일 필터 칩 선택 */
const onChangeChunkProfFilter = (value: string) => {
  if (fileChunkProfFilter.value === value) return
  fileChunkProfFilter.value = value
  fileCurrentPage.value = 1
  void handleSelectFileLibraryList()
}

const onFileSearch = () => {
  if (fileCurrentPage.value !== 1) fileCurrentPage.value = 1
  void handleSelectFileLibraryList()
}

/** NCP 저장 경로: repository/카테고리ID/실제파일명 */
const buildRepositoryStoreFilePath = (originalName: string, categoryId: string): string => {
  const safeCategoryId = String(categoryId ?? '').trim()
  const safeOriginalName = String(originalName ?? '')
    .trim()
    .replace(/[\\/]/g, '_')

  return `repository/${safeCategoryId}/${safeOriginalName}`
}

/** presign → 스토리지 PUT → 저장소 메타 준비 (로딩·토스트 없음) */
const performFileLibraryUpload = async (
  file: File,
  metadata?: {
    categoryId: string
    secLvl?: string
    docTitle?: string
    docLang?: string
    docDesc?: string
    keywords?: string
    docSrc?: string
  },
): Promise<{ ok: true; payload: FileLibrarySavePayload } | { ok: false; message: string }> => {
  const categoryId = String(metadata?.categoryId ?? '').trim()
  if (!categoryId) {
    return { ok: false, message: '카테고리를 선택해 주세요.' }
  }
  const storeFilePath = buildRepositoryStoreFilePath(file.name, categoryId)
  const presign = await fetchSaveDocumentFile({
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    fileSize: String(file.size),
    storeFilePath,
  })
  const uploadUrl = String(presign.uploadUrl ?? '').trim()
  const filePath = String(presign.filePath ?? '').trim()
  if (!uploadUrl || !filePath) {
    return { ok: false, message: '업로드 URL 발급에 실패했습니다.' }
  }
  const uploaded = await handleUploadByPresignedUrl(uploadUrl, file)
  if (!uploaded) {
    return { ok: false, message: '파일 업로드에 실패했습니다.' }
  }
  const payload: FileLibrarySavePayload = {
    fileName: file.name,
    filePath,
    fileSize: String(file.size),
    fileType: file.type || 'application/octet-stream',
    categoryId,
    secLvl: String(metadata?.secLvl ?? ''),
    docTitle: String(metadata?.docTitle ?? ''),
    docLang: String(metadata?.docLang ?? ''),
    docDesc: String(metadata?.docDesc ?? ''),
    keywords: String(metadata?.keywords ?? ''),
    docSrc: String(metadata?.docSrc ?? ''),
  }
  return { ok: true, payload }
}

/** 구축 결과를 확인 중인 데이터셋 ID — 같은 데이터셋을 중복해서 확인하지 않는다 */
const watchingBuildDatasetIds = new Set<string>()
const BUILD_WATCH_INTERVAL_MS = 3000
const BUILD_WATCH_MAX_MS = 10 * 60 * 1000

/**
 * 등록으로 시작된 데이터셋 구축 결과를 toast로 알린다.
 * 서버가 구축 중(002)으로 표시한 뒤 응답하므로, 002에서 벗어나면 끝난 것이다 (003 성공 / 그 외 실패).
 * 화면을 닫거나 새로고침하면 확인이 멈추고 toast는 뜨지 않는다 (구축은 서버에서 계속된다).
 */
const handleWatchDatasetBuild = (datasetIds: string[]) => {
  const targets = datasetIds.filter((id) => !watchingBuildDatasetIds.has(id))
  if (targets.length === 0) return
  targets.forEach((id) => watchingBuildDatasetIds.add(id))
  const deadline = Date.now() + BUILD_WATCH_MAX_MS

  const tick = async () => {
    try {
      const res = await fetchDatasetLinkList()
      for (const ds of res.dataList ?? []) {
        if (!targets.includes(ds.datasetId) || !watchingBuildDatasetIds.has(ds.datasetId)) continue
        if (ds.datasetBuildStatusCd === '002') continue
        watchingBuildDatasetIds.delete(ds.datasetId)
        if (ds.datasetBuildStatusCd === '003') {
          openToast({ message: `'${ds.dsNm}' 데이터셋 구축이 완료되었습니다.`, type: 'success' })
        } else {
          openToast({
            message: `'${ds.dsNm}' 데이터셋 구축에 실패했습니다. 데이터셋 화면에서 재구축해 주세요.`,
            type: 'error',
          })
        }
      }
    } catch {
      // 일시적인 조회 실패는 다음 주기에 다시 확인한다
    }
    if (targets.some((id) => watchingBuildDatasetIds.has(id)) && Date.now() < deadline) {
      setTimeout(tick, BUILD_WATCH_INTERVAL_MS)
    } else {
      targets.forEach((id) => watchingBuildDatasetIds.delete(id))
    }
  }
  setTimeout(tick, BUILD_WATCH_INTERVAL_MS)
}

/** 모달 등에서 선택한 여러 파일을 순차 업로드 (로딩·목록 갱신·요약 토스트 1회) */
const handleSaveFileLibraryBatch = async (
  files: File[],
  metadata?: {
    categoryId: string
    secLvl?: string
    docLang?: string
    docDesc?: string
    keywords?: string
    docSrc?: string
  },
  /** 파일별 문서 제목 (files와 같은 순서) */
  docTitles: string[] = [],
  /** 연결할 데이터셋 ID (선택) */
  datasetIds: string[] = [],
) => {
  if (files.length === 0) {
    openToast({ message: '업로드할 파일을 선택해 주세요.', type: 'warning' })
    return
  }
  openLoading({ text: '파일을 업로드하는 중...' })
  let success = 0
  let firstFailMessage: string | null = null
  let buildDatasetIds: string[] = []
  const uploadedPayloadList: FileLibrarySavePayload[] = []
  try {
    for (const [idx, file] of files.entries()) {
      const result = await performFileLibraryUpload(file, {
        ...metadata,
        categoryId: metadata?.categoryId ?? '',
        docTitle: docTitles[idx],
      })
      if (result.ok) {
        uploadedPayloadList.push(result.payload)
      } else if (!firstFailMessage) {
        firstFailMessage = result.message
      }
    }
    if (uploadedPayloadList.length > 0) {
      const saveRes = await fetchSaveFileLibraryBatch(uploadedPayloadList, datasetIds)
      if (saveRes.successYn) {
        buildDatasetIds = saveRes.buildDatasetIdList ?? []
        const successCnt = Number(saveRes.successCnt ?? uploadedPayloadList.length)
        success = Number.isFinite(successCnt)
          ? Math.max(0, Math.min(uploadedPayloadList.length, Math.trunc(successCnt)))
          : uploadedPayloadList.length
        if (success < uploadedPayloadList.length && !firstFailMessage) {
          firstFailMessage = saveRes.returnMsg ?? '일부 파일 정보 저장에 실패했습니다.'
        }
      } else if (!firstFailMessage) {
        firstFailMessage = saveRes.returnMsg ?? '파일 정보 저장에 실패했습니다.'
      }
    }
    if (success === files.length) {
      openToast({ message: `${success}개 파일이 등록되었습니다.`, type: 'success' })
    } else if (success > 0) {
      openToast({
        message: `${success}개 등록됨 · ${files.length - success}개 실패${firstFailMessage ? ` (${firstFailMessage})` : ''}`,
        type: 'warning',
      })
    } else {
      openToast({ message: firstFailMessage ?? '파일 등록에 실패했습니다.', type: 'error' })
    }
    await handleSelectFileLibraryList()
    handleWatchDatasetBuild(buildDatasetIds)
  } catch {
    openToast({ message: '파일 등록에 실패했습니다.', type: 'error' })
  } finally {
    closeLoading()
  }
}

/**
 * 등록 모달의 데이터셋 선택지 조회.
 * 호출 전에 화면에서 '/doc-dataset' 기능 권한을 확인한다 (서버는 이 API의 권한을 검사하지 않는다).
 * 구축 완료(003)가 아닌 데이터셋은 연결만 되고 자동 구축되지 않아 라벨로 구분한다.
 * 연결 즉시 구축은 데이터셋에 저장된 청킹 방식으로 돌기 때문에 방식도 라벨에 붙인다 (여기서 바꾸지는 않는다).
 */
const handleSelectDatasetLinkOptions = async () => {
  try {
    const res = await fetchDatasetLinkList()
    datasetLinkOptions.value = (res.dataList ?? [])
      .filter((ds) => ds.useYn === 'Y' && !['002', 'BUILDING'].includes(ds.datasetBuildStatusCd))
      .map((ds) => {
        // 백엔드는 null 을 "" 로 보내므로 LLM 일 때만 LLM, 나머지는 프로파일 (데이터셋 화면과 같은 규칙)
        const chunkLabel = ds.chunkModeCd === CHUNK_MODE.LLM ? 'LLM' : '프로파일'
        const isBuilt = ds.datasetBuildStatusCd === '003'
        const suffix = isBuilt ? chunkLabel : `${chunkLabel} · 연결만`
        return { label: `${ds.dsNm} (${suffix})`, value: ds.datasetId, dsNm: ds.dsNm, chunkLabel, isBuilt }
      })
  } catch {
    datasetLinkOptions.value = []
  }
}

/** 파일 관리 탭: 선택한 여러 파일 삭제 처리 (USE_YN='N') */
const handleDeleteFileLibraryBatch = async (docFileIds: string[]) => {
  const ids = docFileIds.map((id) => id.trim()).filter(Boolean)
  if (ids.length === 0) {
    openToast({ message: '삭제할 파일을 선택해 주세요.', type: 'warning' })
    return
  }
  openLoading({ text: '삭제 처리하는 중...' })
  try {
    const res = await fetchSaveUseYnN(ids)
    if (res.successYn) {
      openToast({ message: `${ids.length}개 파일이 삭제 처리되었습니다.`, type: 'success' })
    } else {
      openToast({ message: res.returnMsg ?? '삭제 처리에 실패했습니다.', type: 'error' })
    }
    await handleSelectFileLibraryList()
  } catch {
    openToast({ message: '삭제 처리에 실패했습니다.', type: 'error' })
  } finally {
    closeLoading()
  }
}

/** 파일 관리 탭: 삭제된 파일(USE_YN='N') 완전 삭제 */
const handleDeleteFileLibraryPermanentBatch = async (docFileIds: string[]) => {
  const ids = docFileIds.map((id) => id.trim()).filter(Boolean)
  if (ids.length === 0) {
    openToast({ message: '삭제할 파일을 선택해 주세요.', type: 'warning' })
    return false
  }
  openLoading({ text: '파일을 완전 삭제하는 중...' })
  try {
    const res = await fetchDeleteFileLibrary(ids)
    if (res.successYn) {
      openToast({ message: `${ids.length}개 파일이 완전 삭제되었습니다.`, type: 'success' })
      await handleSelectFileLibraryList()
      return true
    }
    openToast({ message: res.returnMsg ?? '파일 완전 삭제에 실패했습니다.', type: 'error' })
    return false
  } catch {
    openToast({ message: '파일 완전 삭제에 실패했습니다.', type: 'error' })
    return false
  } finally {
    closeLoading()
  }
}

const handleUpdateFileLibrary = async (data: {
  docFileId: string
  categoryId: string
  secLvl?: string
  docTitle?: string
  docLang?: string
  docDesc?: string
  keywords?: string
  docSrc?: string
  datasetIdList?: string[]
}) => {
  openLoading({ text: '파일 정보를 수정하는 중...' })
  try {
    const res = await fetchUpdateFileLibrary(data)
    if (res.successYn) {
      const buildDatasetIds = res.buildDatasetIdList ?? []
      openToast({ message: '파일 메타데이터가 수정되었습니다.', type: 'success' })
      await handleSelectFileLibraryList()
      handleWatchDatasetBuild(buildDatasetIds)
      return true
    }
    openToast({ message: res.returnMsg ?? '파일 메타데이터 수정에 실패했습니다.', type: 'error' })
    return false
  } finally {
    closeLoading()
  }
}

// ===== URL 액션 =====
const handleSelectUrlList = async () => {
  openLoading({ text: 'URL 목록을 불러오는 중...' })
  try {
    const res = await fetchUrlList({
      findContent: urlSearchKeyword.value || undefined,
      useYn: urlStatusFilter.value === 'all' ? undefined : urlStatusFilter.value,
      categoryId: urlCategoryFilter.value === 'all' ? undefined : urlCategoryFilter.value,
      page: urlCurrentPage.value,
      pageSize: urlPageSize,
    })
    urlList.value = res.dataList ?? []
    urlTotalCount.value = res.totalCnt ?? 0
  } finally {
    closeLoading()
  }
}

const handleSaveUrl = async (data: Partial<UrlItem>) => {
  const urlName = String(data.urlName ?? '').trim()
  const targetName = urlName ? `'${urlName}'` : '이 URL'
  const confirmed = await openConfirm({
    title: 'URL 저장',
    message: `${targetName}을(를) 저장하시겠습니까?`,
  })
  if (!confirmed) return false

  openLoading({ text: 'URL을 저장하는 중...' })
  try {
    const res = await fetchSaveUrl(data)
    if (!res.successYn) {
      openToast({ message: res.returnMsg ?? 'URL 저장에 실패했습니다.', type: 'error' })
      return false
    }
  } finally {
    closeLoading()
  }
  await handleSelectUrlList()
  return true
}

const handleUpdateUrl = async (data: Partial<UrlItem>) => {
  const urlName = String(data.urlName ?? '').trim()
  const targetName = urlName ? `'${urlName}'` : '이 URL'
  const confirmed = await openConfirm({
    title: 'URL 수정',
    message: `${targetName}을(를) 수정하시겠습니까?`,
  })
  if (!confirmed) return false

  openLoading({ text: 'URL을 수정하는 중...' })
  try {
    const res = await fetchUpdateUrl(data)
    if (!res.successYn) {
      openToast({ message: res.returnMsg ?? 'URL 수정에 실패했습니다.', type: 'error' })
      return false
    }
  } finally {
    closeLoading()
  }
  await handleSelectUrlList()
  return true
}

const handleDeleteUrl = async (urlIds: string[]) => {
  const validIds = (Array.isArray(urlIds) ? urlIds : []).map((id) => String(id ?? '').trim()).filter(Boolean)
  if (validIds.length === 0) return false

  const confirmed = await openConfirm({
    title: 'URL 삭제',
    message: `선택한 ${validIds.length}개 URL을 삭제하시겠습니까?`,
  })
  if (!confirmed) return false

  openLoading({ text: 'URL을 삭제하는 중...' })
  try {
    const res = await fetchDeleteUrl(validIds)
    if (res.successYn) {
      openToast({ message: 'URL이 삭제되었습니다.', type: 'success' })
    } else {
      openToast({ message: res.returnMsg ?? 'URL 삭제에 실패했습니다.', type: 'error' })
    }
  } finally {
    closeLoading()
  }
  await handleSelectUrlList()
  return true
}

// ===== 스크래핑 SSE 스트림 =====
const scrapingStream = ref<EventSource | null>(null)
const isScrapingInProgress = ref(false)
const scrapingProgress = ref({ current: 0, total: 0 })

const closeScrapingStream = () => {
  if (scrapingStream.value) {
    scrapingStream.value.close()
    scrapingStream.value = null
  }
}

const startScrapingStream = (urlIdList?: string[]) => {
  closeScrapingStream()

  const params = new URLSearchParams()
  if (urlIdList && urlIdList.length > 0) {
    urlIdList.forEach((id) => params.append('urlIdList', id))
  }
  const qs = params.toString()
  const stream = new EventSource(`/api/repository/scrapingStream.do${qs ? '?' + qs : ''}`)
  scrapingStream.value = stream
  isScrapingInProgress.value = true

  stream.addEventListener('progress', (e: MessageEvent) => {
    const data = JSON.parse(e.data) as {
      urlId: string
      urlAddr: string
      status: string
      current: number
      total: number
    }
    scrapingProgress.value = { current: data.current, total: data.total }

    // 목록 전체 재조회 없이 해당 row만 인메모리 업데이트 → 깜빡임 없음
    const statusCd = data.status === 'processing' ? '002' : data.status === 'done' ? '003' : '004'
    const idx = urlList.value.findIndex((u) => u.urlId === data.urlId)
    if (idx !== -1) {
      urlList.value[idx] = { ...urlList.value[idx], urlCrawlStatusCd: statusCd }
    }
  })

  stream.addEventListener('done', async () => {
    isScrapingInProgress.value = false
    closeScrapingStream()
    openToast({ message: '스크래핑이 완료되었습니다.' })
    await handleSelectUrlList() // 최종 상태(마지막 수집일 등) 반영
  })

  stream.onerror = () => {
    isScrapingInProgress.value = false
    closeScrapingStream()
    openToast({ message: '스크래핑 중 연결이 끊어졌습니다.', type: 'error' })
  }
}

const handleBatchScraping = () => {
  startScrapingStream()
}

const handleSelectedScraping = (urlIdList: string[]) => {
  startScrapingStream(urlIdList)
}

const stopScrapingStream = () => {
  closeScrapingStream()
  isScrapingInProgress.value = false
}

const handleToggleUrlStatus = async (urlId: string, active: boolean) => {
  const useYn = active ? 'Y' : 'N'
  const nextLabel = active ? '활성화' : '비활성화'
  const confirmed = await openConfirm({
    title: 'URL 상태 변경',
    message: `URL의 상태를 ${nextLabel}로 변경하시겠습니까?`,
  })
  if (!confirmed) return false

  openLoading({ text: 'URL 상태를 변경하는 중...' })
  try {
    await fetchToggleUrlStatus(urlId, useYn)
  } finally {
    closeLoading()
  }
  await handleSelectUrlList()
  return true
}

/** 파일 미리보기 모달 (FilePreviewModal) — PDF.js 뷰어 */
const isFilePreviewOpen = ref(false)
const filePreviewDocFileId = ref('')
const filePreviewTitle = ref('')
const filePreviewDocFileOptions = ref<{ label: string; value: string }[]>([])

/** 파일 저장소 목록 행 — 단일 파일 미리보기 */
const handleOpenFileLibraryPreview = (row: FileLibraryItem) => {
  const docFileId = String(row.docFileId ?? '').trim()
  if (!docFileId) {
    openToast({ message: '미리보기할 파일 정보가 없습니다.', type: 'warning' })
    return
  }
  const label = String(row.fileName ?? '').trim() || '파일'
  filePreviewDocFileId.value = docFileId
  filePreviewTitle.value = label
  filePreviewDocFileOptions.value = [{ label, value: docFileId }]
  isFilePreviewOpen.value = true
}

/** 파일 저장소 목록 행 — 단일 파일 다운로드 */
const handleDownloadFileLibraryRow = async (row: FileLibraryItem) => {
  const docFileId = String(row.docFileId ?? '').trim()
  if (!docFileId) {
    openToast({ message: '다운로드할 파일 정보가 없습니다.', type: 'warning' })
    return
  }
  await onDownloadFile(docFileId)
}

/** 모달 @close 시 상태 정리 */
const onCloseFilePreview = () => {
  filePreviewDocFileOptions.value = []
  filePreviewDocFileId.value = ''
  filePreviewTitle.value = ''
}

const handleSelectCodeOptions = async () => {
  const secLvlCodes = await getCodes('DC000001')
  secLvlOptions.value = mapCodeOptions(secLvlCodes)
}

/** 코드 옵션 매핑 */
const mapCodeOptions = (codes: CodeItem[]) => [
  { label: '선택', value: '' },
  ...codes.map((item: CodeItem) => ({
    label: item.codeNm,
    value: item.codeId,
  })),
]

// 문서 아이콘
const getDocIconClass = (fileType: string) => {
  if (fileType === 'pdf') return 'doc-icon-pdf'
  if (fileType === 'txt') return 'doc-icon-txt'
  if (fileType === 'doc') return 'doc-icon-doc'
  return 'doc-icon-default'
}
const getDocIconName = (fileType: string) => {
  if (fileType === 'pdf') return 'icon-file-pdf'
  if (fileType === 'txt') return 'icon-file-txt'
  if (fileType === 'doc') return 'icon-file-doc'
  return 'icon-document'
}
export const useRepositoryStore = () => {
  return {
    isLoading,
    activeRepositoryTab,
    // URL
    urlList,
    urlTotalCount,
    urlSearchKeyword,
    urlStatusFilter,
    urlCategoryFilter,
    urlCurrentPage,
    urlPageSize,
    handleSelectUrlList,
    handleSaveUrl,
    handleUpdateUrl,
    handleDeleteUrl,
    handleToggleUrlStatus,
    handleBatchScraping,
    handleSelectedScraping,
    isScrapingInProgress,
    scrapingProgress,
    stopScrapingStream,
    handleOpenFileLibraryPreview,
    handleDownloadFileLibraryRow,
    isFilePreviewOpen,
    filePreviewDocFileId,
    filePreviewTitle,
    filePreviewDocFileOptions,
    onCloseFilePreview,
    secLvlOptions,
    datasetLinkOptions,
    handleSelectDatasetLinkOptions,
    handleSelectCodeOptions,
    getDocIconClass,
    getDocIconName,
    // 파일 라이브러리
    fileSearchKeyword,
    fileSelectedCategoryId,
    fileLibraryList,
    fileTotalCount,
    fileCurrentPage,
    filePageSize,
    fileUseYn,
    fileLibraryLoading,
    fileLibraryError,
    handleSelectFileLibraryList,
    onFileSearch,
    // 청킹 프로파일
    fileChunkProfFilter,
    chunkProfileList,
    chunkProfileSummary,
    handleSelectChunkProfileFilterInfo,
    onChangeChunkProfFilter,
    handleSaveFileLibraryBatch,
    handleDeleteFileLibraryBatch,
    handleDeleteFileLibraryPermanentBatch,
    handleUpdateFileLibrary,
  }
}
