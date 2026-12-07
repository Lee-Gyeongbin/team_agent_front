import { useApi } from '~/composables/com/useApi'
import type { OrgItem, OrgUserItem } from '~/types/org-manage'

/** 사용자 선택 모달용 조직/사용자 API (공통 사용) */
export const useUserSelectApi = () => {
  const { get, post } = useApi()

  /** 전체 조직 목록 조회 */
  const fetchOrgList = async (): Promise<OrgItem[]> => {
    const res = await get<{ list?: OrgItem[] }>('/orgmanage/selectOrgList.do')
    return res.list ?? []
  }

  /** 특정 조직의 소속 사용자 목록 조회 */
  const fetchOrgUserList = async (orgId: string): Promise<OrgUserItem[]> => {
    const res = await post<{ list?: OrgUserItem[] }>('/orgmanage/selectUserList.do', { orgId })
    return res.list ?? []
  }

  /**
   * 조직(하위 조직 포함) 사용자 목록 — 사용 중인 사용자만, 이름순.
   * nameKeyword 가 있으면 조직과 무관하게 전체 사용자에서 이름·아이디로 검색한다.
   */
  const fetchOrgUserTreeList = async (orgId: string, nameKeyword = ''): Promise<OrgUserItem[]> => {
    const res = await post<{ list?: OrgUserItem[] }>('/orgmanage/selectOrgUserList.do', { orgId, nameKeyword })
    return res.list ?? []
  }

  return { fetchOrgList, fetchOrgUserList, fetchOrgUserTreeList }
}
