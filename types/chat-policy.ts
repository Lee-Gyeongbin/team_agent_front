// 금지어/필터링
export interface ChatPolicyFilterData {
  inputBanWords: ChatPolicyBanWord[] // 입력 금지어
  outputBanWords: ChatPolicyBanWord[] // 출력 금지어
  policies: ChatPolicyContentPolicy[] // 컨텐츠 필터링 정책
}

// 금지어
export interface ChatPolicyBanWord {
  wordId: string // WORD_ID
  word: string // WORD
  wordType: string // WORD_TYPE (input / output)
  useYn: 'Y' | 'N' // USE_YN
  createDt: string // CREATE_DT
}

// 컨텐츠 필터링 정책
export interface ChatPolicyContentPolicy {
  filterCd: string // FILTER_CD
  filterName: string // FILTER_NAME (CODE_NM)
  filterDesc: string // FILTER_DESC (DESCRIPTION)
  applyYn: 'Y' | 'N' // APPLY_YN
  useYn: 'Y' | 'N' // USE_YN
  createDt: string // CREATE_DT
  modifyDt: string // MODIFY_DT
}

// 토큰/응답 제한
export interface ChatPolicyLimitData {
  limitId: string // LIMIT_ID
  // 사용량 제한
  dayUserLmt: number // DAY_USER_LMT
  monOrgLmt: number // MON_ORG_LMT
  modifyDt: string // MODIFY_DT
}
