import type { ChatPolicyFilterData, ChatPolicyLimitData } from '~/types/chat-policy'
import { useApi } from '~/composables/com/useApi'

export const useChatPolicyApi = () => {
  const { get, post } = useApi()

  /** 금지어/필터링 조회 */
  const fetchFilterData = async (): Promise<{ data: ChatPolicyFilterData }> => {
    return get<{ data: ChatPolicyFilterData }>(`/chat-policy/filter/data.do`)
  }

  /** 금지어/필터링 저장 */
  const fetchSaveFilter = async (data: Partial<ChatPolicyFilterData>) => {
    return post<{ data: ChatPolicyFilterData }>(`/chat-policy/filter/save.do`, data)
  }

  /** 사용 기준 조회 */
  const fetchLimitData = async (): Promise<{ data: ChatPolicyLimitData }> => {
    return get<{ data: ChatPolicyLimitData }>(`/chat-policy/limit/data.do`)
  }

  /** 사용 기준 저장 */
  const fetchSaveLimit = async (data: Partial<ChatPolicyLimitData>) => {
    return post<{ data: ChatPolicyLimitData }>(`/chat-policy/limit/save.do`, data)
  }

  return {
    fetchFilterData,
    fetchSaveFilter,
    fetchLimitData,
    fetchSaveLimit,
  }
}
