import { ref } from 'vue'
import { useUserSelectApi } from '~/composables/com/useUserSelectApi'
import type { OrgUserItem } from '~/types/org-manage'

/** 이름순 정렬 (조직 단건 API 는 생성일 역순) */
const sortByName = (users: OrgUserItem[]): OrgUserItem[] =>
  [...users].sort((a, b) => String(a.userNm || '').localeCompare(String(b.userNm || ''), 'ko'))

const toErrorMessage = (error: unknown): string =>
  error instanceof Error && error.message ? error.message : '직원 목록 조회에 실패했습니다.'

/**
 * 공통 사용자 조회(OrgUserPicker) 데이터 상태.
 * useUserSelectStore 와 달리 상태를 호출마다 새로 만든다 — 본창과 모달에 동시에 띄워도 선택 조직·목록이 섞이지 않는다.
 * 조직 선택·검색 모두 API 1회 호출 (하위 조직 포함·검색은 서버 재귀 쿼리 orgManage.selectOrgUserList 가 처리).
 * null = 아직 조회 안 함, [] = 조회했고 0건.
 */
export const useOrgUserPicker = () => {
  const { fetchOrgUserList, fetchOrgUserTreeList } = useUserSelectApi()

  const selectedOrgId = ref<string | null>(null)
  const orgUsers = ref<OrgUserItem[] | null>(null)
  const isOrgUserLoading = ref(false)
  const orgUserErrorMessage = ref('')

  /** 전체 직원 대상 검색 결과 (이름·아이디) */
  const searchUsers = ref<OrgUserItem[] | null>(null)
  const isSearchLoading = ref(false)
  const searchErrorMessage = ref('')

  /** 빠르게 연속 요청될 때 늦게 도착한 이전 응답을 버리기 위한 순번 */
  let orgRequestSeq = 0
  let searchRequestSeq = 0

  /** 조직 선택 → 소속 직원 조회 (includeSubOrg 면 하위 조직 직원 포함) */
  const handleSelectOrg = async (orgId: string, includeSubOrg = false): Promise<void> => {
    const requestSeq = ++orgRequestSeq
    selectedOrgId.value = orgId
    orgUserErrorMessage.value = ''
    isOrgUserLoading.value = true
    try {
      const users = includeSubOrg ? await fetchOrgUserTreeList(orgId) : sortByName(await fetchOrgUserList(orgId))
      if (requestSeq !== orgRequestSeq) return
      orgUsers.value = users
    } catch (error) {
      if (requestSeq !== orgRequestSeq) return
      orgUsers.value = null
      orgUserErrorMessage.value = toErrorMessage(error)
    } finally {
      if (requestSeq === orgRequestSeq) isOrgUserLoading.value = false
    }
  }

  /** 전체 직원 검색 (이름·아이디) — 검색할 때마다 서버 조회 1회 */
  const handleSearchUsers = async (keyword: string): Promise<void> => {
    const requestSeq = ++searchRequestSeq
    searchErrorMessage.value = ''
    isSearchLoading.value = true
    try {
      const users = await fetchOrgUserTreeList('', keyword)
      if (requestSeq !== searchRequestSeq) return
      searchUsers.value = users
    } catch (error) {
      if (requestSeq !== searchRequestSeq) return
      searchUsers.value = null
      searchErrorMessage.value = toErrorMessage(error)
    } finally {
      if (requestSeq === searchRequestSeq) isSearchLoading.value = false
    }
  }

  return {
    selectedOrgId,
    orgUsers,
    isOrgUserLoading,
    orgUserErrorMessage,
    searchUsers,
    isSearchLoading,
    searchErrorMessage,
    handleSelectOrg,
    handleSearchUsers,
  }
}
