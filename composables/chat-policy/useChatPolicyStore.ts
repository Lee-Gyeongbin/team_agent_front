import { useChatPolicyApi } from '~/composables/chat-policy/useChatPolicyApi'
import type { ChatPolicyFilterData, ChatPolicyLimitData } from '~/types/chat-policy'

const { fetchFilterData, fetchSaveFilter, fetchLimitData, fetchSaveLimit } = useChatPolicyApi()

const filterData = ref<ChatPolicyFilterData>({
  inputBanWords: [],
  outputBanWords: [],
  policies: [],
})

/** 금지어/필터링 조회 */
const handleSelectFilterData = async () => {
  try {
    const response = await fetchFilterData()
    const data = response.data ?? {}
    filterData.value = {
      inputBanWords: data.inputBanWords ?? [],
      outputBanWords: data.outputBanWords ?? [],
      policies: data.policies ?? [],
    }
  } catch {
    openToast({ message: '금지어/필터링 조회 실패' })
  }
}

/** 금지어/필터링 저장 */
const handleSaveFilter = async (data: Partial<ChatPolicyFilterData>) => {
  openConfirm({
    title: '금지어/필터링 저장',
    message: '금지어/필터링 정책을 저장하시겠습니까?',
    onConfirm: async () => {
      try {
        await fetchSaveFilter(data)
        handleSelectFilterData()
        openToast({ message: '금지어/필터링이 저장되었습니다.', type: 'success' })
      } catch {
        openToast({ message: '금지어/필터링 저장 실패', type: 'error' })
      }
    },
  })
}

/** 토큰/응답 제한 */
const limitData = ref<ChatPolicyLimitData>({
  limitId: '',
  dayUserLmt: 0,
  monOrgLmt: 0,
  modifyDt: '',
})

/** 토큰/응답 제한 조회 */
const handleSelectLimitData = async () => {
  try {
    const response = await fetchLimitData()
    limitData.value = response.data ?? {}
  } catch {
    openToast({ message: '사용 한도 조회 실패' })
  }
}

/** 토큰/응답 제한 저장 */
const handleSaveLimit = async (data: Partial<ChatPolicyLimitData>) => {
  openConfirm({
    title: '사용 한도 저장',
    message: '사용 한도 설정을 저장하시겠습니까?',
    onConfirm: async () => {
      try {
        await fetchSaveLimit(data)
        await handleSelectLimitData()
        openToast({ message: '사용 한도 설정이 저장되었습니다.', type: 'success' })
      } catch {
        openToast({ message: '사용 한도 설정 저장 실패', type: 'error' })
      }
    },
  })
}

export const useChatPolicyStore = () => {
  return {
    filterData,
    handleSelectFilterData,
    handleSaveFilter,
    limitData,
    handleSelectLimitData,
    handleSaveLimit,
  }
}
