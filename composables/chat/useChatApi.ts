import { useApi } from '~/composables/com/useApi'
import type {
  ModelOption,
  SubOption,
  ChatRoom,
  AgtFilterItem,
  ChatLogListRow,
  ChatRefRow,
  VisualizationStatDetailItem,
  VisualizationStatItem,
  SaveChatLogReactionResponse,
  KnowledgeItem,
  ChatFileSavePayload,
  ChatFileSaveResponse,
  ChatFileViewResponse,
  DmListResponse,
  RegionTreeResponse,
  UserNewsInterestCategoryResponse,
  NewsInterestSaveResponse,
} from '~/types/chat'
import type { Agent } from '~/types/agent'
import type { FileMeta, FileUploadResponse } from '~/types/file'

export const useChatApi = () => {
  const { get, post } = useApi()
  // 채팅방 목록 조회
  const fetchSelectChatRoomList = async (
    userId: string,
  ): Promise<{ list: ChatRoom[]; agtFilterList: AgtFilterItem[] }> => {
    return get<{ list: ChatRoom[]; agtFilterList: AgtFilterItem[] }>(
      `/ai/chatbot/selectChatRoomList.do?userId=${encodeURIComponent(userId)}`,
    )
  }
  // 채팅 화면용 에이전트 목록 조회
  const fetchSelectAgentListForChat = async (): Promise<{ agentList: Agent[] }> => {
    return get<{ agentList: Agent[] }>('/ai/chatbot/selectAgentListForChat.do')
  }
  // 모델 목록 조회
  const fetchSelectModelList = async (): Promise<{ modelList: ModelOption[] }> => {
    return get<{ modelList: ModelOption[] }>('/ai/chatbot/selectModelList.do')
  }
  // RAG 데이터 목록 조회 (에이전트별 데이터셋)
  const fetchSelectRagDsList = async (agentId: string): Promise<{ subOptionList: SubOption[] }> => {
    return get<{ subOptionList: SubOption[] }>(`/ai/chatbot/selectRagDsList.do?agentId=${encodeURIComponent(agentId)}`)
  }
  // 데이터마트 조회 (에이전트별)
  const fetchSelectDmList = async (agentId: string, roomId?: string): Promise<DmListResponse> => {
    const roomQuery = roomId?.trim() ? `&roomId=${encodeURIComponent(roomId)}` : ''
    return get<DmListResponse>(`/ai/chatbot/selectDmList.do?agentId=${encodeURIComponent(agentId)}${roomQuery}`)
  }
  // 지역 트리 조회 (점심 추천 위치 선택)
  const fetchSelectRegionTree = async (coords?: { lat: number; lng: number } | null): Promise<RegionTreeResponse> => {
    let path = '/region/selectRegionTree.do'
    if (coords != null && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
      path += `?${new URLSearchParams({ lat: String(coords.lat), lng: String(coords.lng) }).toString()}`
    }
    return get<RegionTreeResponse>(path)
  }
  // CHAT 대화방 등록
  const fetchCreateChatRoom = async (
    content: string,
    svcTy: string,
    modelId?: string,
  ): Promise<{ data: ChatRoom | null; successYn?: boolean; returnMsg?: string }> => {
    return post<{ data: ChatRoom | null; successYn?: boolean; returnMsg?: string }>('/ai/chatbot/createChatRoom.do', {
      content,
      svcTy,
      modelId,
    })
  }
  // CHAT 전송 전 사용 한도(사용자·조직·모델)·입력 필터(개인정보·금지어) 검사 (successYn=false면 returnMsg 안내)
  const fetchCheckInput = async (
    content: string,
    modelId?: string,
  ): Promise<{ successYn: boolean; returnMsg?: string }> => {
    return post<{ successYn: boolean; returnMsg?: string }>('/ai/chatbot/checkInput.do', { content, modelId })
  }
  // CHAT 첨부파일 메타 저장 (응답 본문은 JSON 최상위 — useApi는 axios처럼 data로 감싸지 않음)
  const fetchCreateChatFile = async (payload: ChatFileSavePayload): Promise<ChatFileSaveResponse> => {
    return post<ChatFileSaveResponse>('/ai/chatbot/saveChatFile.do', payload)
  }
  // CHAT 첨부파일 업로드 presigned URL 발급
  const fetchCreateChatFileUploadUrl = async (
    meta: Pick<FileMeta, 'fileName' | 'fileType' | 'fileSize' | 'filePath'> & Partial<FileMeta>,
  ): Promise<FileUploadResponse> => {
    return post<FileUploadResponse>('/ai/chatbot/saveChatFileUploadUrl.do', meta)
  }
  // CHAT 첨부파일 orphan 표기 (ws 전송 실패 등)
  const fetchMarkChatFileOrphan = async (chatFileIdList: string[]): Promise<{ successYn?: boolean }> => {
    return post<{ successYn?: boolean }>('/ai/chatbot/markChatFileOrphan.do', { chatFileIdList })
  }
  /** 채팅 첨부 미리보기 URL (TB_CHAT_FILE + 대화방 소유자 검증) */
  const fetchViewChatFile = async (chatFileId: string): Promise<ChatFileViewResponse> => {
    return post<ChatFileViewResponse>('/ai/chatbot/viewChatFile.do', { chatFileId })
  }
  /** 공유 채팅방 첨부 미리보기 URL (소유자 사용자 검증 없음 — 공유 페이지 전용) */
  const fetchViewChatFileShare = async (chatFileId: string): Promise<ChatFileViewResponse> => {
    return post<ChatFileViewResponse>('/ai/chatbot/viewChatFile_share.do', { chatFileId })
  }
  // CHAT 대화방 로그 목록 조회
  const fetchSelectChatLogList = async (roomId: string): Promise<{ list: ChatLogListRow[] }> => {
    return get<{ list: ChatLogListRow[] }>(`/ai/chatbot/selectChatLogList.do?roomId=${encodeURIComponent(roomId)}`)
  }
  // 참조 문서 목록 조회
  const fetchSelectChatRef = async (logId: string): Promise<{ list: ChatRefRow[] }> => {
    return get<{ list: ChatRefRow[] }>(`/ai/chatbot/selectChatDocList.do?logId=${encodeURIComponent(logId)}`)
  }
  // 좋아요/싫어요 등록
  const fetchCreateChatLogReaction = async (
    logId: string,
    satisYn: string,
    satisContent?: string,
    /** 싫어요 시 공통코드(CD000001) 선택 사유 코드 */
    satisCd?: string,
  ): Promise<SaveChatLogReactionResponse> => {
    return post<SaveChatLogReactionResponse>('/ai/chatbot/saveSatisYn.do', {
      logId,
      satisYn,
      satisContent,
      ...(satisCd ? { satisCd } : {}),
    })
  }
  // 시각화 데이터 목록 조회
  const fetchSelectTableDataList = async ({
    logId,
  }: {
    logId: string
  }): Promise<{
    statList?: VisualizationStatItem[]
    statDetailList?: VisualizationStatDetailItem[]
  }> => {
    return get<{
      statList?: VisualizationStatItem[]
      statDetailList?: VisualizationStatDetailItem[]
    }>(`/ai/chatbot/selectTableDataList.do?logId=${encodeURIComponent(logId)}`)
  }
  // 카테고리 목록 조회
  const fetchSelectKnowledgeList = async (): Promise<{ dataList: KnowledgeItem[] }> => {
    return get<{ dataList: KnowledgeItem[] }>('/ai/chatbot/selectKnowledgeList.do')
  }
  // 지식창고 저장
  const fetchCreateKnowledge = async (logId: string, categoryId: string): Promise<void> => {
    return post('/ai/chatbot/saveKnowledge.do', { logId, categoryId })
  }
  // 채팅방 고정
  const fetchPinChatRoom = async (room: ChatRoom): Promise<void> => {
    return post('/ai/chatbot/pinChatRoom.do', { roomId: room.roomId })
  }
  // 채팅방 이름 변경
  const fetchRenameChatRoom = async (roomId: string, roomTitle: string): Promise<void> => {
    return post('/ai/chatbot/renameChatRoom.do', { roomId, roomTitle })
  }
  // 채팅방 삭제
  const fetchDeleteChatRoom = async (roomId: string): Promise<void> => {
    return post('/ai/chatbot/deleteChatRoom.do', { roomId })
  }
  // 채팅방에 첨부파일 업로드 내역이 있는지 확인
  const fetchCheckRoomAttachment = async (roomId: string): Promise<{ hasAttachment: boolean }> => {
    return post<{ hasAttachment: boolean }>('/ai/chatbot/checkRoomAttachment.do', { roomId })
  }
  // 공유 토큰 발급 — includeAttachment(Y/N)와 함께 토큰 테이블에 insert
  const fetchCreateShareToken = async (
    roomId: string,
    includeAttachment: 'Y' | 'N',
  ): Promise<{ shareToken: string }> => {
    return post<{ shareToken: string }>('/ai/chatbot/createShareToken.do', { roomId, includeAttachment })
  }
  // 공유 토큰으로 채팅 로그 조회
  const fetchSelectSharedChatLogList = async (
    shareToken: string,
  ): Promise<{ list: ChatLogListRow[]; successYn: boolean; returnMsg: string; fileShareYn?: 'Y' | 'N' }> => {
    return get<{ list: ChatLogListRow[]; successYn: boolean; returnMsg: string; fileShareYn?: 'Y' | 'N' }>(
      `/ai/chatbot/selectSharedChatLogList.do?shareToken=${encodeURIComponent(shareToken)}`,
    )
  }

  /** 공유 토큰 기준 대화 로그를 신규 roomId 채팅방으로 복사 (대화 이어가기) */
  const fetchCopySharedChatLogsToRoom = async (payload: {
    roomId: string
    shareToken: string
    /** 파일 공유 여부 — Y: 채팅 파일도 복사, N: 파일 제외 */
    fileShareYn: 'Y' | 'N'
  }): Promise<{ successYn?: boolean; returnMsg?: string }> => {
    return post<{ successYn?: boolean; returnMsg?: string }>('/ai/chatbot/copySharedChatLogsToRoom.do', payload)
  }

  /** 사용자 관심 뉴스 카테고리 목록 조회 — 세션 userId는 서버에서 설정 */
  const fetchSelectUserNewsInterestCategory = async (): Promise<UserNewsInterestCategoryResponse> => {
    return post<UserNewsInterestCategoryResponse>('/ai/chatbot/selectUserNewsInterestCategory.do', {})
  }

  /** 사용자 관심 뉴스 카테고리 저장 — newsCategoryCodeIdList: NC000001 codeId 배열 */
  const fetchSaveUserNewsInterestCategories = async (
    newsCategoryCodeIdList: string[],
  ): Promise<NewsInterestSaveResponse> => {
    return post<NewsInterestSaveResponse>('/ai/chatbot/saveUserNewsInterestCategories.do', {
      newsCategoryCodeIdList,
    })
  }

  return {
    fetchSelectAgentListForChat,
    fetchSelectChatRoomList,
    fetchSelectModelList,
    fetchSelectRagDsList,
    fetchSelectDmList,
    fetchSelectRegionTree,
    fetchCreateChatRoom,
    fetchCheckInput,
    fetchCreateChatFileUploadUrl,
    fetchCreateChatFile,
    fetchViewChatFile,
    fetchViewChatFileShare,
    fetchMarkChatFileOrphan,
    fetchSelectChatLogList,
    fetchSelectChatRef,
    fetchSelectTableDataList,
    fetchCreateChatLogReaction,
    fetchSelectKnowledgeList,
    fetchCreateKnowledge,
    fetchPinChatRoom,
    fetchRenameChatRoom,
    fetchDeleteChatRoom,
    fetchCheckRoomAttachment,
    fetchCreateShareToken,
    fetchSelectSharedChatLogList,
    fetchCopySharedChatLogsToRoom,
    fetchSelectUserNewsInterestCategory,
    fetchSaveUserNewsInterestCategories,
  }
}
