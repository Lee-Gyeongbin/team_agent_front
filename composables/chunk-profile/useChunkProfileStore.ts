import { useChunkProfileApi } from '~/composables/chunk-profile/useChunkProfileApi'
import { openToast } from '~/composables/useToast'
import type {
  ChunkProfile,
  ChunkProfileDocJudge,
  ChunkProfileReindexImpact,
  ChunkProfileSavePayload,
  ChunkProfileSummary,
} from '~/types/chunk-profile'

/**
 * 청킹 프로파일 화면 상태 (pages/chunk-profile)
 * - 목록은 판정 순서대로 온다. 기본 프로파일(defaultYn Y)은 항상 마지막이고 드래그 대상이 아니다.
 */
const {
  fetchChunkProfileSummary,
  fetchChunkProfileList,
  fetchSaveChunkProfile,
  fetchUpdateChunkProfileOrder,
  fetchChunkProfileReindexImpact,
  fetchRequestChunkProfileReindex,
  fetchUnassignedDocList,
  fetchRunDocProfile,
} = useChunkProfileApi()

const isLoading = ref(true)
const hasError = ref(false)
const summary = ref<ChunkProfileSummary | null>(null)
/** 판정 순서를 바꿀 수 있는 프로파일 (드래그 대상) */
const orderedProfiles = ref<ChunkProfile[]>([])
/** 기본 프로파일 — 표 맨 아래 고정 */
const defaultProfile = ref<ChunkProfile | null>(null)

const isEditModalOpen = ref(false)
const editTarget = ref<ChunkProfile | null>(null)

const isReindexModalOpen = ref(false)
const reindexImpact = ref<ChunkProfileReindexImpact | null>(null)

/** 미배정 문서 판정 모달 */
const isJudgeModalOpen = ref(false)
/** 판정 대상(열 때) → 판정 결과(실행 후). null = 아직 조회 안 함 */
const judgeDocs = ref<ChunkProfileDocJudge[] | null>(null)
const isJudging = ref(false)
/** 판정을 한 번이라도 돌렸는지 — 결과 칸 표시·닫을 때 새로고침 판단 */
const hasJudged = ref(false)
/** 실행 후 남은 미배정 문서 수 */
const judgeRemainCnt = ref(0)

/** 크기를 바꾼 뒤 재색인 요청을 아직 안 한 프로파일 */
const reindexNeededProfiles = computed(() =>
  [...orderedProfiles.value, ...(defaultProfile.value ? [defaultProfile.value] : [])].filter(
    (p) => p.reindexNeededYn === 'Y',
  ),
)

const applyList = (list: ChunkProfile[]) => {
  orderedProfiles.value = list.filter((p) => p.defaultYn !== 'Y')
  defaultProfile.value = list.find((p) => p.defaultYn === 'Y') || null
}

const handleSelectAll = async () => {
  hasError.value = false
  try {
    const [summaryRes, listRes] = await Promise.all([fetchChunkProfileSummary(), fetchChunkProfileList()])
    summary.value = summaryRes.data || null
    applyList(Array.isArray(listRes.dataList) ? listRes.dataList : [])
  } catch {
    hasError.value = true
  } finally {
    isLoading.value = false
  }
}

/** 드래그 후 판정 순서 저장 — 실패하면 서버 순서로 되돌린다 */
const handleSaveOrder = async () => {
  const orderList = orderedProfiles.value.map((p, i) => ({ profId: p.profId, sortOrd: i + 1 }))
  try {
    const res = await fetchUpdateChunkProfileOrder(orderList)
    if (res.result === 'FAIL') {
      openToast({ message: res.msg || '판정 순서를 저장하지 못했습니다.', type: 'warning' })
    } else {
      openToast({ message: '판정 순서를 저장했습니다.' })
    }
  } finally {
    await handleSelectAll()
  }
}

/** 사용 여부 토글 */
const handleToggleUse = async (profile: ChunkProfile, useYn: 'Y' | 'N') => {
  await handleSaveProfile({ profId: profile.profId, useYn })
}

/** 저장 — 성공하면 true */
const handleSaveProfile = async (payload: ChunkProfileSavePayload): Promise<boolean> => {
  const res = await fetchSaveChunkProfile(payload)
  if (res.result === 'FAIL') {
    openToast({ message: res.msg || '저장하지 못했습니다.', type: 'warning' })
    return false
  }
  openToast({ message: '저장되었습니다.' })
  await handleSelectAll()
  return true
}

const openEditModal = (profile: ChunkProfile) => {
  editTarget.value = profile
  isEditModalOpen.value = true
}

/** 재색인 대상 확인 — 크기를 바꾼 프로파일 기준 */
const openReindexModal = async () => {
  const profIdList = reindexNeededProfiles.value.map((p) => p.profId)
  if (!profIdList.length) return
  const res = await fetchChunkProfileReindexImpact(profIdList)
  reindexImpact.value = res.data || null
  isReindexModalOpen.value = true
}

/** 재색인 요청 기록 */
const handleRequestReindex = async (): Promise<boolean> => {
  const profIdList = reindexNeededProfiles.value.map((p) => p.profId)
  if (!profIdList.length) return false
  const res = await fetchRequestChunkProfileReindex(profIdList)
  if (res.result === 'FAIL') {
    openToast({ message: res.msg || '재색인 요청을 기록하지 못했습니다.', type: 'warning' })
    return false
  }
  openToast({ message: '재색인 요청을 기록했습니다. 문서데이터셋 화면에서 재구축하세요.' })
  await handleSelectAll()
  return true
}

/** 판정 실행 모달 열기 — 미배정 문서 목록 조회 */
const openJudgeModal = async () => {
  judgeDocs.value = null
  hasJudged.value = false
  judgeRemainCnt.value = 0
  isJudgeModalOpen.value = true
  const res = await fetchUnassignedDocList()
  judgeDocs.value = Array.isArray(res.dataList) ? res.dataList : []
}

/** 판정 실행 — 결과를 모달에 채운다 */
const handleRunDocProfile = async () => {
  isJudging.value = true
  try {
    const res = await fetchRunDocProfile()
    if (res.result === 'FAIL' || !res.data) {
      openToast({ message: res.msg || '판정하지 못했습니다.', type: 'warning' })
      return
    }
    judgeDocs.value = Array.isArray(res.data.resultList) ? res.data.resultList : []
    judgeRemainCnt.value = Number(res.data.remainCnt) || 0
    hasJudged.value = true
    openToast({ message: `${judgeDocs.value.length}건을 판정했습니다.` })
  } finally {
    isJudging.value = false
  }
}

/** 판정 모달 닫기 — 판정했으면 통계·문서 수를 다시 불러온다 */
const closeJudgeModal = async () => {
  isJudgeModalOpen.value = false
  if (hasJudged.value) await handleSelectAll()
}

export const useChunkProfileStore = () => {
  return {
    isLoading,
    hasError,
    summary,
    orderedProfiles,
    defaultProfile,
    reindexNeededProfiles,
    isEditModalOpen,
    editTarget,
    isReindexModalOpen,
    reindexImpact,
    handleSelectAll,
    handleSaveOrder,
    handleToggleUse,
    handleSaveProfile,
    openEditModal,
    openReindexModal,
    handleRequestReindex,
    isJudgeModalOpen,
    judgeDocs,
    isJudging,
    hasJudged,
    judgeRemainCnt,
    openJudgeModal,
    handleRunDocProfile,
    closeJudgeModal,
  }
}
