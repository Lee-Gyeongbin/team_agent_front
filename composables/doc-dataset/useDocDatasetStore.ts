import { useDocDatasetApi } from '~/composables/doc-dataset/useDocDatasetApi'
import { useChunkProfileApi } from '~/composables/chunk-profile/useChunkProfileApi'
import { openToast } from '~/composables/useToast'
import type { ChunkProfileDist } from '~/types/chunk-profile'
import type { CodeItem } from '~/types/codes'
import type {
  DocDataset,
  DocDatasetDetail,
  DocDatasetForm,
  DocDatasetHistory,
  DocDatasetSavePayload,
  DocDatasetSearchResult,
  DocDatasetSearchSummary,
  Prompt,
  DocDatasetSourceListResponse,
  DocDatasetSummary,
} from '~/types/doc-dataset'
const {
  fetchDocDatasetList,
  fetchDocDatasetSummary,
  fetchDocDataset,
  fetchDatasetSrcList,
  fetchSaveDocDataset,
  fetchDeleteDocDataset,
  fetchToggleActiveDocDataset,
  fetchDocDatasetHistoryList,
  fetchSaveDocDatasetHistory,
  fetchDeleteDocDatasetHistory,
  fetchSearchDocDataset,
} = useDocDatasetApi()
const { fetchDocChunkProfileDist } = useChunkProfileApi()

// ===== 상태 변수 =====
// 로딩
const isLoading = ref(true)
// 생성 모달
const isCreateModalOpen = ref(false)
// 모달 상태(생성/수정)
const modalMode = ref<'create' | 'edit'>('create')
// 삭제 모달
const isDeleteModalOpen = ref(false)
// 섹션 접기 상태 (기본정보만 열림)
const sectionCollapsed = reactive([false, true, true, true, true, true])
// 테스트 모달
const isTestModalOpen = ref(false)
// 변경 이력 모달
const isHistoryModalOpen = ref(false)
// 프롬프트 목록
const promptList = ref<Prompt[]>([])
// ===== 변수 목록 =====
// 데이터셋 목록
const datasetList = ref<DocDataset[]>([])
// 데이터셋 요약
const summary = ref<DocDatasetSummary>({
  totalDatasetCount: 0,
  activeDatasetCount: 0,
  inactiveDatasetCount: 0,
  totalVectorCount: 0,
  avgSearchQuality: 0,
  totalSourceCount: 0,
  totalDocCount: 0,
  totalUrlCount: 0,
})
// 기본 폼
const getDefaultForm = (): DocDatasetForm => ({
  name: '',
  description: '',
  version: '',
  useDocument: true,
  selectedDocFileIds: [],
  useUrl: true,
  selectedUrlIds: [],
  forceRebuild: false,
  useLowercasing: false,
  useWhitespaceNorm: false,
  useSpecialCharRemoval: false,
  useSingleCellText: true,
  promptId: '',
  llmCd: '',
  embeddingModel: '',
  vectorDb: '004',
})

// 코드 옵션 목록
// 청킹 알고리즘 옵션 — 전환 전 데이터셋의 기존 청킹 설정 표시용 (선택 UI 없음)
const chunkAlgorithmOptions = ref<{ label: string; value: string }[]>([])
// 임베딩 모델 옵션
const embeddingModelOptions = ref<{ label: string; value: string }[]>([])
// 벡터 DB 옵션
const vectorDbOptions = ref<{ label: string; value: string }[]>([])
// LLM 옵션
const llmOptions = ref<{ label: string; value: string }[]>([])

// 선택 데이터셋 상세
const selectedDatasetDetail = ref<DocDatasetDetail | null>(null)
// 선택 데이터셋 문서 목록
const selectedDatasetDocList = ref<DocDatasetSourceListResponse['docList']>([])
// 선택 데이터셋 URL 목록
const selectedDatasetUrlList = ref<DocDatasetSourceListResponse['urlList']>([])
// 폼 데이터
const formData = reactive<DocDatasetForm>(getDefaultForm())
// 선택 문서의 청킹 프로파일 분포 — null = 아직 조회 안 함, [] = 선택 문서 0건
const docProfDist = ref<ChunkProfileDist[] | null>(null)

// 수정 데이터셋 ID
const editingDatasetId = ref('')
// 수정 데이터셋 폼 데이터
const editFormData = ref<Partial<DocDatasetForm> | undefined>(undefined)
// 삭제 데이터셋 ID
const deleteTargetId = ref('')
// 테스트 데이터셋 ID
const testDatasetId = ref('')
// 변경 이력 데이터셋 ID
const historyDatasetId = ref('')

// 데이터셋 구축 진행률/메시지
const buildProgressMap = ref<Record<string, number>>({})
const buildMessageMap = ref<Record<string, string>>({})
const buildStreamMap = new Map<string, EventSource>()
const buildProgressTargetMap = ref<Record<string, number>>({})
const buildProgressTimerMap = new Map<string, ReturnType<typeof setInterval>>()
const initialSelectedDocFileIds = ref<string[]>([])
const initialPreprocessSignature = ref('')
const initialEmbeddingModelCd = ref('')
const initialVectorDbCd = ref('')

type BuildUpdateType = 'init' | 'add' | 'replace_all' | 'delete_some'
interface BuildStreamStartParams {
  updateType: BuildUpdateType
  addDocFileIds: string[]
  deleteDocFileIds: string[]
  vectorDiffYn: 'Y' | 'N'
}

interface DatasetBuildEventData {
  status?: string
  progress?: number
  message?: string
  /** 파이프라인 실패 시 상세 메시지 (SSE error 이벤트 등) */
  error?: string
  jobId?: string
  pipeline?: string
}

const clampProgress = (progress: number) => Math.min(100, Math.max(0, progress))
const clampInProgress = (progress: number) => Math.min(99, Math.max(0, progress))
const PROGRESS_ANIMATE_INTERVAL_MS = 120
const PROGRESS_ANIMATE_STEP = 2
const BUILD_COMPLETE_HOLD_MS = 400

// 데이터셋 구축 진행 진행률 애니메이션 중지
const handleStopBuildProgressAnimation = (datasetId: string) => {
  const timer = buildProgressTimerMap.get(datasetId)
  if (!timer) return
  clearInterval(timer)
  buildProgressTimerMap.delete(datasetId)
}

// 데이터셋 구축 진행 진행률 애니메이션 시작
const handleAnimateBuildProgress = (datasetId: string) => {
  if (buildProgressTimerMap.has(datasetId)) return

  const timer = setInterval(() => {
    const current = buildProgressMap.value[datasetId] ?? 0
    const target = buildProgressTargetMap.value[datasetId] ?? current

    if (target <= current) {
      if (target < current) {
        buildProgressMap.value[datasetId] = target
      }
      handleStopBuildProgressAnimation(datasetId)
      return
    }

    // 다음 진행률 계산
    const next = Math.min(current + PROGRESS_ANIMATE_STEP, target)
    buildProgressMap.value[datasetId] = next
    if (next >= target) {
      handleStopBuildProgressAnimation(datasetId)
    }
  }, PROGRESS_ANIMATE_INTERVAL_MS)

  buildProgressTimerMap.set(datasetId, timer)
}

// 데이터셋 구축 진행 이벤트 데이터 파싱
const parseBuildEventData = (rawData: string): DatasetBuildEventData | null => {
  if (!rawData) return null
  try {
    return JSON.parse(rawData) as DatasetBuildEventData
  } catch {
    return null
  }
}

/** SSE 구축 이벤트에서 사용자에게 보여줄 에러 문구 (error 우선, 없으면 message) */
const getBuildStreamErrorMessage = (eventData: DatasetBuildEventData | null): string | undefined => {
  if (!eventData) return undefined
  const fromError = typeof eventData.error === 'string' ? eventData.error.trim() : ''
  const fromMessage = typeof eventData.message === 'string' ? eventData.message.trim() : ''
  return fromError || fromMessage || undefined
}

// 데이터셋 구축 진행 스트림 종료
const handleCloseBuildStream = (datasetId: string) => {
  // 데이터셋 구축 진행 스트림 조회
  const stream = buildStreamMap.get(datasetId)
  // 데이터셋 구축 진행 스트림 조회 실패 시 종료
  if (!stream) return
  // 데이터셋 구축 진행 스트림 종료
  stream.close()
  // 데이터셋 구축 진행 스트림 맵에서 삭제
  buildStreamMap.delete(datasetId)
}

// 모든 데이터셋 구축 진행 스트림 종료
const handleCloseAllBuildStreams = () => {
  buildStreamMap.forEach((stream) => stream.close())
  buildStreamMap.clear()
  // 모든 데이터셋 구축 진행 진행률 타이머 초기화
  buildProgressTimerMap.forEach((timer) => clearInterval(timer))
  // 모든 데이터셋 구축 진행 진행률 타이머 맵 초기화
  buildProgressTimerMap.clear()
}
// 데이터셋 구축 진행 상태 업데이트
const handleUpdateBuildProgress = (datasetId: string, rawData: string) => {
  // 이벤트 데이터 파싱
  const eventData = parseBuildEventData(rawData)
  if (!eventData) return

  // 진행률 업데이트
  if (typeof eventData.progress === 'number') {
    // 진행률 타겟 업데이트
    const current = buildProgressMap.value[datasetId] ?? 0
    const nextTarget = clampInProgress(eventData.progress)
    if (nextTarget <= current) return
    // 진행률 타겟 업데이트
    buildProgressTargetMap.value[datasetId] = nextTarget
    // 진행률 애니메이션 시작
    handleAnimateBuildProgress(datasetId)
  }
}

// 데이터셋 구축 진행 상태 초기화
const handleClearBuildState = (datasetId: string) => {
  // 진행률 애니메이션 중지
  handleStopBuildProgressAnimation(datasetId)
  // 진행률 맵 초기화
  buildProgressMap.value = Object.fromEntries(Object.entries(buildProgressMap.value).filter(([id]) => id !== datasetId))
  // 메시지 맵 초기화
  buildMessageMap.value = Object.fromEntries(Object.entries(buildMessageMap.value).filter(([id]) => id !== datasetId))
  // 진행률 타겟 맵 초기화
  buildProgressTargetMap.value = Object.fromEntries(
    Object.entries(buildProgressTargetMap.value).filter(([id]) => id !== datasetId),
  )
}

// 데이터셋 구축 진행 스트림 시작 쿼리 스트링 생성
const buildStartQueryString = (datasetId: string, params?: BuildStreamStartParams) => {
  const query = new URLSearchParams()
  query.append('datasetId', datasetId)
  if (!params) return query.toString()
  query.append('update_type', params.updateType)
  query.append('vector_diff_yn', params.vectorDiffYn)
  params.addDocFileIds.forEach((docFileId) => {
    query.append('add_doc_file_ids', docFileId)
  })
  params.deleteDocFileIds.forEach((docFileId) => {
    query.append('delete_doc_file_ids', docFileId)
  })
  return query.toString()
}

const buildPreprocessSignature = (form: DocDatasetForm): string => {
  // 청킹은 화면에서 고르지 않으므로(문서별 청킹 프로파일) 텍스트 전처리 옵션만 비교한다
  return JSON.stringify({
    useLowercasing: form.useLowercasing,
    useWhitespaceNorm: form.useWhitespaceNorm,
    useSpecialCharRemoval: form.useSpecialCharRemoval,
    useSingleCellText: form.useSingleCellText,
  })
}

const toSortedDocFileIds = (docFileIds: string[]) => [...new Set((docFileIds ?? []).map(String))].sort()

/** 선택된 URL ID 목록으로부터 연결된 docFileId 배열을 추출 */
const getUrlDocFileIds = (urlIds: string[]): string[] => {
  const urlSet = new Set(urlIds)
  const ids: string[] = []
  for (const url of selectedDatasetUrlList.value ?? []) {
    if (!urlSet.has(url.urlId) || !url.docFileIds) continue
    url.docFileIds.split(',').forEach((id) => {
      if (id.trim()) ids.push(id.trim())
    })
  }
  return ids
}

const hasDocSourceChanged = (currentDocFileIds: string[]): boolean => {
  if (modalMode.value !== 'edit') return true
  const prev = toSortedDocFileIds(initialSelectedDocFileIds.value)
  const current = toSortedDocFileIds(currentDocFileIds)
  if (prev.length !== current.length) return true
  return prev.some((docFileId, idx) => docFileId !== current[idx])
}

const hasPreprocessChanged = (form: DocDatasetForm): boolean => {
  if (modalMode.value !== 'edit') return true
  return initialPreprocessSignature.value !== buildPreprocessSignature(form)
}

const hasEmbeddingChanged = (form: DocDatasetForm): boolean => {
  if (modalMode.value !== 'edit') return true
  return (
    initialEmbeddingModelCd.value !== String(form.embeddingModel ?? '') ||
    initialVectorDbCd.value !== String(form.vectorDb ?? '')
  )
}

const hasBuildConfigChanges = (form: DocDatasetForm): boolean => {
  const urlDocFileIds = getUrlDocFileIds(form.selectedUrlIds ?? [])
  const allCurrentDocFileIds = [...(form.selectedDocFileIds ?? []), ...urlDocFileIds]
  return (
    form.forceRebuild ||
    hasDocSourceChanged(allCurrentDocFileIds) ||
    hasPreprocessChanged(form) ||
    hasEmbeddingChanged(form)
  )
}

// 데이터셋 구축 진행 스트림 시작 파라미터 생성
const createBuildStreamStartParams = (form: DocDatasetForm): BuildStreamStartParams => {
  // 수동 문서 + URL 연결 파일 ID를 합산하여 실제 구축 대상 파일 ID 집합 구성
  const urlDocFileIds = getUrlDocFileIds(form.selectedUrlIds ?? [])
  const currentDocFileIds = [...(form.selectedDocFileIds ?? []), ...urlDocFileIds]
  const prevSet = new Set((initialSelectedDocFileIds.value ?? []).map(String))
  const currentSet = new Set((currentDocFileIds ?? []).map(String))
  const addDocFileIds = [...currentSet].filter((docFileId) => !prevSet.has(docFileId))
  const deleteDocFileIds = [...prevSet].filter((docFileId) => !currentSet.has(docFileId))
  const isPreprocessChanged = hasPreprocessChanged(form)
  const vectorDiffYn: 'Y' | 'N' =
    modalMode.value === 'edit' && initialVectorDbCd.value !== String(form.vectorDb ?? '') ? 'Y' : 'N'

  // 전체 재구축 선택 시에도 init — 서버가 전환 전('N') 데이터셋을 청킹 프로파일 방식으로 바꾼다
  if (form.forceRebuild || isPreprocessChanged || prevSet.size === 0) {
    // init 타입에도 현재 전체 파일 ID를 전달 — Python 빌드 API가 DB 경로(TB_DS_URL→TB_DOC_FILE)를
    // 직접 조회하지 않을 때도 URL 연결 파일을 올바르게 구축할 수 있도록 함
    return {
      updateType: 'init',
      addDocFileIds: [...currentSet],
      deleteDocFileIds: [],
      vectorDiffYn,
    }
  }
  if (addDocFileIds.length > 0 && deleteDocFileIds.length > 0) {
    return { updateType: 'replace_all', addDocFileIds, deleteDocFileIds, vectorDiffYn }
  }
  if (addDocFileIds.length > 0) {
    return { updateType: 'add', addDocFileIds, deleteDocFileIds: [], vectorDiffYn }
  }
  if (deleteDocFileIds.length > 0) {
    return { updateType: 'delete_some', addDocFileIds: [], deleteDocFileIds, vectorDiffYn }
  }

  return {
    updateType: 'init',
    addDocFileIds: [],
    deleteDocFileIds: [],
    vectorDiffYn,
  }
}

// 데이터셋 구축 진행 스트림 시작
const handleStartBuildStream = (datasetId: string, params?: BuildStreamStartParams) => {
  if (typeof window === 'undefined') return
  if (!datasetId) return

  // 데이터셋 구축 진행 스트림 종료
  handleCloseBuildStream(datasetId)
  // 진행률 맵 초기화
  buildProgressMap.value[datasetId] = 0
  // 진행률 타겟 맵 초기화
  buildProgressTargetMap.value[datasetId] = 0
  // 메시지 맵 초기화
  buildMessageMap.value[datasetId] = '벡터 생성 작업이 진행 중입니다.'
  const dataset = datasetList.value.find((item) => item.datasetId === datasetId)
  // 데이터셋 구축 진행 상태 업데이트
  if (dataset) {
    dataset.datasetBuildStatusCd = 'BUILDING'
  }

  // 데이터셋 구축 진행 스트림 중계
  const queryString = buildStartQueryString(datasetId, params)
  const stream = new EventSource(`/api/dataset/buildStream.do?${queryString}`)
  buildStreamMap.set(datasetId, stream)

  // 이벤트 리스너 등록
  const eventNames = ['start', 'pipe1', 'pipe2', 'pipe3', 'pipe4', 'pipe5', 'pipe6', 'done', 'error']
  eventNames.forEach((eventName) => {
    // 이벤트 발생 시 처리 (emitter.send()에서 받는 이벤트 리스너)
    stream.addEventListener(eventName, (event) => {
      const messageEvent = event as MessageEvent
      // 이벤트 데이터 파싱
      const eventData = parseBuildEventData(messageEvent.data)
      // 진행 상태 업데이트
      handleUpdateBuildProgress(datasetId, messageEvent.data)

      // 에러 이벤트 처리 — data.error 또는 data.message
      const buildErrMsg = getBuildStreamErrorMessage(eventData)
      if ((eventName === 'error' || eventData?.status === 'failed') && buildErrMsg) {
        openToast({ message: buildErrMsg, type: 'error' })
      }

      const isBuildFailed = eventName === 'error' || eventData?.status === 'error' || eventData?.status === 'failed'

      // 완료/실패 터미널 이벤트 (실패 시 status: failed 로 스트림 종료되는 경우 포함)
      if (
        eventName === 'done' ||
        eventName === 'error' ||
        eventData?.status === 'error' ||
        eventData?.status === 'failed'
      ) {
        if (isBuildFailed) {
          // 실패: 진행률 100%로 올리지 않음, 구축 UI·스트림 종료 후 서버 구축 상태 동기화
          handleStopBuildProgressAnimation(datasetId)
          handleClearBuildState(datasetId)
          const ds = datasetList.value.find((item) => item.datasetId === datasetId)
          if (ds) {
            ds.datasetBuildStatusCd = '001'
          }
          handleCloseBuildStream(datasetId)
          void (async () => {
            openLoading({ text: '구축 상태를 동기화하는 중...' })
            try {
              await fetchToggleActiveDocDataset(datasetId, '', '001')
            } finally {
              closeLoading()
            }
            await handleSelectAll()
          })()
        } else {
          // 성공 완료: 100% 표시 후 스트림 종료 및 목록 새로고침
          handleStopBuildProgressAnimation(datasetId)
          buildProgressTargetMap.value[datasetId] = 100
          buildProgressMap.value[datasetId] = clampProgress(100)
          handleCloseBuildStream(datasetId)
          window.setTimeout(() => {
            void handleSelectAll()
          }, BUILD_COMPLETE_HOLD_MS)
        }
      }
    })
  })

  stream.onerror = () => {
    openToast({ message: '데이터셋 구축 진행 정보를 가져오지 못했습니다.', type: 'error' })
    handleCloseBuildStream(datasetId)
  }
}

// ===== 상태 변경 METHODS =====
const openCreateModal = async () => {
  modalMode.value = 'create'
  editingDatasetId.value = ''
  selectedDatasetDetail.value = null
  initialSelectedDocFileIds.value = []
  initialPreprocessSignature.value = ''
  initialEmbeddingModelCd.value = ''
  initialVectorDbCd.value = ''
  editFormData.value = undefined
  docProfDist.value = null
  // 데이터소스 목록(전체 문서/URL + 카테고리) 조회
  await handleSelectDatasetSrcList()
  isCreateModalOpen.value = true
}
// 테스트
const onTest = async (id: string) => {
  // 카드에서는 datasetId만 넘기므로, 클릭 시점에 dsNm을 확정하기 위해 상세 조회 후 메시지 생성
  const res = await handleSelectDocDataset(id)
  const datasetNm = res.data?.dsNm ?? selectedDatasetDetail.value?.dsNm ?? ''

  const message = `'${datasetNm}' 데이터셋의 테스트 모드를 시작하겠습니다`
  openToast({ message, type: 'success' })

  isTestModalOpen.value = true
  testDatasetId.value = id
}

// ===== 기능 METHODS =====
/** 목록 조회 */
const handleSelectDocDatasetList = async () => {
  openLoading({ text: '데이터셋 정보를 불러오는 중...' })
  try {
    const res = await fetchDocDatasetList()
    datasetList.value = res.dataList
  } finally {
    closeLoading()
  }
}

/** 요약 조회 */
const handleSelectDocDatasetSummary = async () => {
  openLoading({ text: '데이터셋 정보를 불러오는 중...' })
  try {
    const res = await fetchDocDatasetSummary()
    summary.value = res.data
  } finally {
    closeLoading()
  }
}

/** 목록 + 요약 동시 조회 */
const handleSelectAll = async () => {
  await Promise.all([handleSelectDocDatasetList(), handleSelectDocDatasetSummary()])
}

/** 데이터셋 상세 조회 */
const handleSelectDocDataset = async (datasetId: string) => {
  openLoading({ text: '데이터셋 상세를 불러오는 중...' })
  try {
    const res = await fetchDocDataset(datasetId)
    selectedDatasetDetail.value = res.data ?? null
    return res
  } finally {
    closeLoading()
  }
}

/** 데이터소스 목록 조회 */
const handleSelectDatasetSrcList = async () => {
  openLoading({ text: '데이터소스를 불러오는 중...' })
  try {
    const res = await fetchDatasetSrcList()
    // 문서 목록 세팅
    selectedDatasetDocList.value = res.docList ?? []
    // URL 목록 세팅
    selectedDatasetUrlList.value = res.urlList ?? []
  } finally {
    closeLoading()
  }
}

/** 코드 옵션 목록 조회 */
const handleSelectCodeOptions = async () => {
  const [chunkCodes, embedModelCodes, vectorDbCodes, llmCodes] = await Promise.all([
    getCodes('RG000002'),
    getCodes('RG000004'),
    getCodes('RG000005'),
    getCodes('RG000011'),
  ])
  // 코드 옵션 세팅
  chunkAlgorithmOptions.value = mapCodeOptions(chunkCodes)
  embeddingModelOptions.value = mapCodeOptions(embedModelCodes)
  vectorDbOptions.value = mapCodeOptions(vectorDbCodes)
  llmOptions.value = mapCodeOptions(llmCodes)
}

/** 코드 옵션 매핑 */
const mapCodeOptions = (codes: CodeItem[]) => [
  { label: '선택', value: '' },
  ...codes.map((item: CodeItem) => ({
    label: item.codeNm,
    value: item.codeId,
  })),
]

/** 저장 시 데이터셋 생성 */
const onSaveCreate = (data: DocDatasetForm, startBuild: boolean) => {
  const datasetName = data.name?.trim()
  const targetName = datasetName ? `'${datasetName}'` : '이 데이터셋'
  const modeText = modalMode.value === 'edit' ? '수정' : '생성'

  openConfirm({
    title: `데이터셋 ${modeText}`,
    message: startBuild
      ? `${targetName}을(를) 저장하고 구축을 시작하시겠습니까?`
      : `${targetName}을(를) 저장하시겠습니까?`,
    onConfirm: async () => {
      // 청킹 값은 보내지 않는다 — 서버가 정한다(새 데이터셋 = 기본 청킹 프로파일, 전환 전 = 기존 값 유지)
      // 저장 요청 데이터 생성
      const payload: DocDatasetSavePayload = {
        datasetId: editingDatasetId.value || undefined,
        dsNm: data.name,
        description: data.description,
        version: data.version,
        datasetBuildStatusCd: startBuild ? '002' : '001',
        promptId: data.promptId,
        llmCd: data.llmCd,
        embedModelCd: data.embeddingModel,
        vectorDbCd: data.vectorDb,
        chunkCnt: 0,
        srchQual: 0,
        useYn: 'Y',
        lowercaseYn: data.useLowercasing ? 'Y' : 'N',
        wspNormYn: data.useWhitespaceNorm ? 'Y' : 'N',
        specChrRmYn: data.useSpecialCharRemoval ? 'Y' : 'N',
        singleCellText: data.useSingleCellText ? 'Y' : 'N',
        docFileIdList: [...data.selectedDocFileIds, ...getUrlDocFileIds(data.selectedUrlIds ?? [])].map((id) => ({
          docFileId: id,
          datasetId: editingDatasetId.value ?? '',
        })),
        urlIdList: [],
      }

      // 데이터셋 저장
      const { affected, datasetId } = await handleSaveDocDataset(payload)
      // 데이터셋 구축 진행 스트림 시작
      if (startBuild && affected > 0 && datasetId) {
        const buildStartParams = createBuildStreamStartParams(data)
        handleStartBuildStream(datasetId, buildStartParams)
      }
      // 생성/수정 모달 닫기
      isCreateModalOpen.value = false
    },
  })
}

// 상세 데이터를 폼 데이터로 변환
const mapDetailToForm = (
  detail: DocDatasetDetail | null,
  selectedDocFileIds: string[],
  selectedUrlIds: string[],
): DocDatasetForm => {
  return {
    name: detail?.dsNm ?? '',
    description: detail?.description ?? '',
    version: detail?.version ?? '',
    useDocument: detail ? selectedDocFileIds.length > 0 : true,
    selectedDocFileIds,
    useUrl: detail ? selectedUrlIds.length > 0 : true,
    selectedUrlIds,
    forceRebuild: false,
    useLowercasing: detail?.lowercaseYn === 'Y',
    useWhitespaceNorm: detail?.wspNormYn === 'Y',
    useSpecialCharRemoval: detail?.specChrRmYn === 'Y',
    useSingleCellText: detail?.singleCellText === 'Y',
    promptId: '',
    llmCd: detail?.llmCd ?? '',
    embeddingModel: detail?.embedModelCd ?? '',
    vectorDb: detail?.vectorDbCd ?? '',
  }
}

/** 데이터셋 수정 */
const onEdit = async (dataset: DocDataset) => {
  // 데이터셋 상세 조회 (데이터셋, 문서, URL 목록 조회)
  const res = await handleSelectDocDataset(dataset.datasetId)
  const data = res.data
  if (!data) return

  // 카테고리, 문서, url 전체 목록 조회
  await handleSelectDatasetSrcList()

  // 데이터셋과 매핑된 문서, URL ID 목록 세팅
  // TB_DS_DOC이 수동 문서 + URL 연결 파일을 모두 관리하므로 dsDocList에 전체 포함됨
  const dsAllDocFileIds = (res.dsDocList ?? []).map((item) => String(item.docFileId ?? ''))
  const dsUrlIds = (res.dsUrlList ?? []).map((item) => String(item.urlId))
  // initialSelectedDocFileIds: diff 계산용이므로 전체(수동+URL) doc_file_id 보관
  initialSelectedDocFileIds.value = [...dsAllDocFileIds]
  // selectedDocFileIds: DocDatasetSourceDoc 카운트/선택 표시용이므로 수동 문서만 필터링
  // (selectedDatasetDocList는 URL_ID IS NULL 파일만 포함)
  const manualDocFileIdSet = new Set((selectedDatasetDocList.value ?? []).map((d) => String(d.docFileId ?? '')))
  const manualDocFileIds = dsAllDocFileIds.filter((id) => manualDocFileIdSet.has(id))
  const mappedForm = mapDetailToForm(data, manualDocFileIds, dsUrlIds)
  docProfDist.value = null
  initialPreprocessSignature.value = buildPreprocessSignature(mappedForm)
  initialEmbeddingModelCd.value = mappedForm.embeddingModel ?? ''
  initialVectorDbCd.value = mappedForm.vectorDb ?? ''
  // 모달 모드 세팅
  modalMode.value = 'edit'
  // 수정 데이터셋 ID 세팅
  editingDatasetId.value = dataset.datasetId
  // 상세 데이터를 폼 데이터로 변환
  editFormData.value = mappedForm
  isCreateModalOpen.value = true
}

// 삭제 버튼 클릭
const onDelete = (id: string) => {
  deleteTargetId.value = id
  const datasetNm = datasetList.value.find((item) => item.datasetId === id)?.dsNm ?? ''
  const targetName = datasetNm ? `'${datasetNm}'` : '이 데이터셋'

  openConfirm({
    title: '데이터셋 삭제',
    message: `${targetName}을(를) 삭제하시겠습니까?\n벡터 인덱스가 함께 삭제됩니다.`,
    onConfirm: async () => {
      await handleDeleteDocDataset(id)
    },
  })
}

// 변경 이력 버튼 클릭
const onHistory = (id: string) => {
  historyDatasetId.value = id
  isHistoryModalOpen.value = true
}

// 이력 삭제
const onDeleteHistory = async (id: string) => {
  const confirmed = await openConfirm({
    title: '이력 삭제',
    message: '이 변경이력을 삭제하시겠습니까?',
  })
  if (!confirmed) return
  await handleDeleteDocDatasetHistory(id, historyDatasetId.value ?? '')
}

// 구축 중지
const onStopBuild = (id: string) => {
  const datasetNm = datasetList.value.find((item) => item.datasetId === id)?.dsNm ?? ''
  const targetName = datasetNm ? `'${datasetNm}'` : '이 데이터셋'

  openConfirm({
    title: '구축 중지',
    message: `${targetName}의 구축을 중지하시겠습니까?`,
    onConfirm: async () => {
      handleCloseBuildStream(id)
      handleClearBuildState(id)

      openLoading({ text: '구축 중지를 처리하는 중...' })
      try {
        const res = await fetchToggleActiveDocDataset(id, '', '001')
        const affected = typeof res.data === 'number' ? res.data : 0
        if (affected > 0) {
          openToast({ message: '구축 중지되었습니다.', type: 'success' })
        } else {
          openToast({ message: '구축 중지에 실패했습니다.', type: 'error' })
        }
      } finally {
        closeLoading()
      }

      // 목록 + 요약 동시 조회
      await handleSelectAll()
    },
  })
}

// 삭제 버튼 클릭 시 실행(삭제 모달 확인 후 실행)
const doDelete = async () => {
  await handleDeleteDocDataset(deleteTargetId.value)
}

// 데이터셋 저장
const handleSaveDocDataset = async (dataset: DocDatasetSavePayload) => {
  openLoading({ text: '데이터셋을 저장하는 중...' })
  let affected = 0
  let datasetId = ''
  try {
    const res = await fetchSaveDocDataset(dataset)
    affected = typeof res.data === 'number' ? res.data : 0
    datasetId = res.datasetId ?? dataset.datasetId ?? ''
    if (affected > 0) {
      openToast({ message: '데이터셋이 저장되었습니다.', type: 'success' })
    } else {
      openToast({ message: '데이터셋 저장에 실패했습니다.', type: 'error' })
    }
  } finally {
    closeLoading()
  }
  // 목록 + 요약 동시 조회
  await handleSelectAll()
  return { affected, datasetId }
}

// 데이터셋 삭제 실행
const handleDeleteDocDataset = async (id: string) => {
  openLoading({ text: '데이터셋을 삭제하는 중...' })
  try {
    const res = await fetchDeleteDocDataset(id)
    const affected = typeof res.data === 'number' ? res.data : 0
    if (affected > 0) {
      openToast({ message: '데이터셋이 삭제되었습니다.', type: 'success' })
    } else {
      openToast({ message: '데이터셋 삭제에 실패했습니다.', type: 'error' })
    }
  } finally {
    closeLoading()
  }
  isDeleteModalOpen.value = false
  // 목록 + 요약 동시 조회
  await handleSelectAll()
}

// 데이터셋 활성화 토글
const handleToggleActiveDocDataset = (id: string, useYn: string, datasetBuildStatusCd: string) => {
  const nextUseYn = useYn === 'Y' ? 'N' : 'Y'
  if (datasetBuildStatusCd !== '003' && nextUseYn === 'Y') {
    openToast({ message: '구축이 완료된 데이터셋만 활성화할 수 있습니다.', type: 'warning' })
    return false
  } else {
    const nextUseLabel = nextUseYn === 'Y' ? '활성화' : '비활성화'
    const datasetNm = datasetList.value.find((item) => item.datasetId === id)?.dsNm ?? ''
    const targetName = datasetNm ? `'${datasetNm}'` : '이 데이터셋'

    openConfirm({
      title: '활성화 상태 변경',
      message: `${targetName}의 활성화 상태를 ${nextUseLabel}하시겠습니까?`,
      onConfirm: async () => {
        openLoading({ text: '활성화 상태를 변경하는 중...' })
        try {
          const res = await fetchToggleActiveDocDataset(id, nextUseYn, '')
          const affected = typeof res.data === 'number' ? res.data : 0
          if (affected > 0) {
            openToast({ message: '활성화 상태가 변경되었습니다.', type: 'success' })
          } else {
            openToast({ message: '활성화 상태 변경에 실패했습니다.', type: 'error' })
          }
        } finally {
          closeLoading()
        }

        // 목록 + 요약 동시 조회
        await handleSelectAll()
      },
    })
  }
}

// ===== 변경이력 =====
const historyList = ref<DocDatasetHistory[]>([])
const historyTotalCount = ref(0)
const historyPage = ref(1)
const historyPageSize = 5

// 변경이력 목록 조회
const handleSelectDocDatasetHistoryList = async (datasetId: string, page: number = 1) => {
  historyPage.value = page
  openLoading({ text: '이력 목록을 불러오는 중...' })
  try {
    const res = await fetchDocDatasetHistoryList(datasetId, page, historyPageSize)
    historyTotalCount.value = res?.totalCnt ?? 0
    historyList.value = res?.dataList ?? []
  } finally {
    closeLoading()
  }
}

// 변경이력 저장
const handleSaveDocDatasetHistory = async (history: { datasetId: string; version: string; content: string }) => {
  openLoading({ text: '이력을 저장하는 중...' })
  try {
    const res = await fetchSaveDocDatasetHistory({
      datasetId: history.datasetId,
      verNo: history.version,
      chgContent: history.content,
    })
    const affected = typeof res.data === 'number' ? res.data : 0
    if (affected > 0) {
      openToast({ message: '이력이 저장되었습니다.', type: 'success' })
    } else {
      openToast({ message: '이력 저장에 실패했습니다.', type: 'error' })
    }
  } finally {
    closeLoading()
  }
  // 저장 후 첫 페이지로 이동하여 새 이력 표시
  await handleSelectDocDatasetHistoryList(history.datasetId, 1)
}

// 변경이력 삭제
const handleDeleteDocDatasetHistory = async (id: string, datasetId: string) => {
  openLoading({ text: '이력을 삭제하는 중...' })
  try {
    const res = await fetchDeleteDocDatasetHistory(id)
    const affected = typeof res.data === 'number' ? res.data : 0
    if (affected > 0) {
      openToast({ message: '이력이 삭제되었습니다.', type: 'success' })
    } else {
      openToast({ message: '이력 삭제에 실패했습니다.', type: 'error' })
    }
  } finally {
    closeLoading()
  }
  await handleSelectDocDatasetHistoryList(datasetId, historyPage.value)
}

// ===== 청킹 프로파일 안내 =====
/**
 * 모달의 청킹 방식 — 새 데이터셋은 항상 'Y'(문서별 청킹 프로파일),
 * 수정은 상세의 CHUNK_PROF_USE_YN ('N' = 전환 전, 기존 청킹 설정 유지)
 */
const modalChunkProfUseYn = computed<'Y' | 'N'>(() => {
  if (modalMode.value !== 'edit') return 'Y'
  return selectedDatasetDetail.value?.chunkProfUseYn === 'N' ? 'N' : 'Y'
})

/** 전환 전 데이터셋의 기존 청킹 설정 문구 (읽기 전용 표시) */
const legacyChunkText = computed(() => {
  const detail = selectedDatasetDetail.value
  if (!detail) return ''
  const algoNm =
    chunkAlgorithmOptions.value.find((option) => option.value && option.value === detail.chunkAlgoCd)?.label ||
    detail.chunkAlgoCd ||
    '-'
  const size = detail.chunkSize ? `${detail.chunkSize} / ${detail.chunkOverlap || 0}` : '크기 설정 없음'
  return `${algoNm} · ${size}`
})

/** 선택 문서(수동 + URL 연결 파일)의 청킹 프로파일 분포 조회 */
const handleSelectDocProfDist = async (form: DocDatasetForm) => {
  const docFileIds = [
    ...new Set([...(form.selectedDocFileIds ?? []), ...getUrlDocFileIds(form.selectedUrlIds ?? [])].map(String)),
  ]
  if (docFileIds.length === 0) {
    docProfDist.value = []
    return
  }
  try {
    const res = await fetchDocChunkProfileDist(docFileIds)
    docProfDist.value = res.dataList || []
  } catch {
    // 안내용 정보라 실패해도 저장·구축은 막지 않는다
    docProfDist.value = null
  }
}

// ===== 유효성 검사 =====
const validate = (): boolean => {
  if (!formData.name.trim()) {
    openToast({ message: '데이터셋 이름을 입력해주세요.', type: 'warning' })
    sectionCollapsed[0] = false
    return false
  }
  return true
}

// ===== 검색 테스트 =====
const searchResults = ref<DocDatasetSearchResult[]>([])
const searchSummary = ref<DocDatasetSearchSummary>({ totalChunks: 0, avgSimilarity: 0 })
const isSearching = ref(false)

/** RAG 응답 예: { sort, score, text, metadata: { page, file_path, docFileId, chunk_id } } */
const mapDocDatasetTestSearchRow = (row: Record<string, unknown>): DocDatasetSearchResult => {
  const meta =
    typeof row.metadata === 'object' && row.metadata !== null ? (row.metadata as Record<string, unknown>) : {}

  const pickStr = (keys: string[]): string => {
    for (const src of [row, meta]) {
      for (const k of keys) {
        const v = src[k]
        if (v != null && v !== '') return String(v)
      }
    }
    return ''
  }
  const pickNum = (keys: string[]): number => {
    for (const src of [row, meta]) {
      for (const k of keys) {
        const v = src[k]
        if (typeof v === 'number' && !Number.isNaN(v)) return v
        if (typeof v === 'string' && v.trim() !== '') {
          const n = Number(v)
          if (!Number.isNaN(n)) return n
        }
      }
    }
    return 0
  }

  let source = pickStr(['source', 'doc_title', 'filename', 'file_name', 'document', 'doc_nm', 'file_path'])
  if (source) {
    const normalized = source.replace(/\\/g, '/')
    const base = normalized.split('/').pop()
    if (base) source = base
  }

  return {
    chunkId: pickStr(['chunkId', 'chunk_id', 'id']),
    content: pickStr(['content', 'text', 'chunk_text', 'chunk']),
    source,
    page: Math.max(0, Math.floor(pickNum(['page', 'page_no', 'pageNum', 'page_number']))),
    similarity: pickNum(['similarity', 'score', 'sml', 'sml_score', 'cosine_similarity']),
  }
}

const buildDocDatasetSearchSummary = (results: DocDatasetSearchResult[]): DocDatasetSearchSummary => {
  const n = results.length
  if (n === 0) return { totalChunks: 0, avgSimilarity: 0 }
  const sum = results.reduce((s, r) => s + r.similarity, 0)
  return {
    totalChunks: n,
    avgSimilarity: Math.round((sum / n) * 100) / 100,
  }
}

const handleSearchDocDataset = async (params: {
  datasetId: string
  query: string
  topK?: number
  threshold?: number
  rerank?: string
}) => {
  isSearching.value = true
  searchResults.value = []
  searchSummary.value = { totalChunks: 0, avgSimilarity: 0 }
  openLoading({ text: '데이터셋을 검색하는 중...' })
  try {
    const res = await fetchSearchDocDataset(params)
    const rawList = Array.isArray(res.data) ? res.data : []
    const mapped = rawList.map((item) =>
      mapDocDatasetTestSearchRow(typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {}),
    )
    searchResults.value = mapped
    searchSummary.value = buildDocDatasetSearchSummary(mapped)
  } catch (e) {
    openToast({
      message: e instanceof Error ? e.message : '데이터셋 검색에 실패했습니다.',
      type: 'error',
    })
  } finally {
    isSearching.value = false
    closeLoading()
  }
}

const resetSearchResults = () => {
  searchResults.value = []
  searchSummary.value = { totalChunks: 0, avgSimilarity: 0 }
}

export const useDocDatasetStore = () => {
  return {
    // 초기 조회
    isLoading,
    isTestModalOpen,
    getDefaultForm,
    isDeleteModalOpen,
    onDeleteHistory,
    // 생성 모달
    isCreateModalOpen,
    modalMode,
    editFormData,
    formData,
    openCreateModal,
    onEdit,
    onTest,
    onSaveCreate,
    onDelete,
    doDelete,
    onHistory,
    // 데이터셋 목록
    datasetList,
    summary,
    selectedDatasetDetail,
    handleSelectAll,
    handleSelectDocDataset,
    handleSelectDatasetSrcList,
    handleSaveDocDataset,
    buildProgressMap,
    buildMessageMap,
    handleCloseAllBuildStreams,
    handleDeleteDocDataset,
    handleToggleActiveDocDataset,
    // 변경이력
    historyList,
    historyTotalCount,
    historyPage,
    historyPageSize,
    handleSelectDocDatasetHistoryList,
    handleSaveDocDatasetHistory,
    handleDeleteDocDatasetHistory,
    // 코드 조회
    handleSelectCodeOptions,
    chunkAlgorithmOptions,
    embeddingModelOptions,
    vectorDbOptions,
    llmOptions,
    // 검색 테스트
    searchResults,
    searchSummary,
    isSearching,
    handleSearchDocDataset,
    resetSearchResults,
    selectedDatasetDocList,
    selectedDatasetUrlList,
    sectionCollapsed,
    validate,
    // 변경 이력 모달
    isHistoryModalOpen,
    historyDatasetId,
    testDatasetId,
    onStopBuild,
    promptList,
    hasBuildConfigChanges,
    // 청킹 프로파일 안내
    docProfDist,
    modalChunkProfUseYn,
    legacyChunkText,
    handleSelectDocProfDist,
  }
}
