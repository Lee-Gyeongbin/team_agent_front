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

/** 챗봇 사용 정책 저장 (전달된 설정만) */
const handleSavePolicy = ({
  limit,
  filter,
  onLimitSaved,
  onFilterSaved,
}: {
  limit?: ChatPolicyLimitData
  filter?: ChatPolicyFilterData
  onLimitSaved: () => void
  onFilterSaved: () => void
}) => {
  const names = [limit && '사용 한도', filter && '금지어/필터링'].filter(Boolean).join(', ')
  if (!names) {
    openToast({ message: '변경된 내용이 없습니다.', type: 'warning' })
    return
  }

  openConfirm({
    title: '챗봇 사용 정책 저장',
    message: `변경한 ${names} 설정을 저장하시겠습니까?`,
    onConfirm: async () => {
      const failed: string[] = []
      if (limit) {
        try {
          await fetchSaveLimit(limit)
          await handleSelectLimitData()
          onLimitSaved()
        } catch {
          failed.push('사용 한도')
        }
      }
      if (filter) {
        try {
          await fetchSaveFilter(filter)
          await handleSelectFilterData()
          onFilterSaved()
        } catch {
          failed.push('금지어/필터링')
        }
      }
      if (failed.length) {
        openToast({ message: `${failed.join(', ')} 저장 실패`, type: 'error' })
      } else {
        openToast({ message: '챗봇 사용 정책이 저장되었습니다.', type: 'success' })
      }
    },
  })
}

export const useChatPolicyStore = () => {
  return {
    filterData,
    handleSelectFilterData,
    handleSavePolicy,
    limitData,
    handleSelectLimitData,
    handleSaveLimit,
  }
}
