import { useApi } from '~/composables/com/useApi'
import type {
  ChunkProfile,
  ChunkProfileAssignResult,
  ChunkProfileDist,
  ChunkProfileDocJudge,
  ChunkProfileDocJudgeRun,
  ChunkProfileDocMetric,
  ChunkProfileOrderItem,
  ChunkProfileReindexImpact,
  ChunkProfileResult,
  ChunkProfileSavePayload,
  ChunkProfileSummary,
} from '~/types/chunk-profile'

/** 청킹 프로파일 API (ChunkProfileController /chunkProfile) */
export const useChunkProfileApi = () => {
  const { post } = useApi()

  /** 상단 통계 */
  const fetchChunkProfileSummary = () =>
    post<ChunkProfileResult<ChunkProfileSummary>>('/chunkProfile/selectSummary.do', {})

  /** 프로파일 목록 (판정 순서, 기본 프로파일은 마지막) */
  const fetchChunkProfileList = () => post<ChunkProfileResult<ChunkProfile[]>>('/chunkProfile/selectList.do', {})

  /** 저장 — 크기 3개·사용 여부만 반영 */
  const fetchSaveChunkProfile = (payload: ChunkProfileSavePayload) =>
    post<ChunkProfileResult<ChunkProfile>>('/chunkProfile/save.do', payload)

  /** 판정 순서 일괄 변경 (기본 프로파일 제외) */
  const fetchUpdateChunkProfileOrder = (orderList: ChunkProfileOrderItem[]) =>
    post<ChunkProfileResult>('/chunkProfile/updateOrder.do', orderList)

  /** 재색인 영향 조회 */
  const fetchChunkProfileReindexImpact = (profIdList: string[]) =>
    post<ChunkProfileResult<ChunkProfileReindexImpact>>('/chunkProfile/selectReindexImpact.do', { profIdList })

  /** 재색인 요청 기록 (실제 재구축은 문서데이터셋 화면에서) */
  const fetchRequestChunkProfileReindex = (profIdList: string[]) =>
    post<ChunkProfileResult<ChunkProfileReindexImpact>>('/chunkProfile/requestReindex.do', { profIdList })

  /** 문서 배정 근거 */
  const fetchChunkProfileDocMetric = (docFileId: string) =>
    post<ChunkProfileResult<ChunkProfileDocMetric>>('/chunkProfile/selectDocMetric.do', { docFileId })

  /** 문서 수동 배정 */
  const fetchAssignDocChunkProfile = (docFileId: string, profId: string, assignRsn: string) =>
    post<ChunkProfileResult<ChunkProfileAssignResult>>('/chunkProfile/assignDoc.do', {
      docFileId,
      profId,
      assignRsn,
    })

  /** 자동 판정으로 되돌리기 */
  const fetchResetDocChunkProfile = (docFileId: string) =>
    post<ChunkProfileResult<ChunkProfileAssignResult>>('/chunkProfile/resetDocAssign.do', { docFileId })

  /** 데이터셋 모달 — 선택 문서의 프로파일 분포 (DatasetController) */
  const fetchDocChunkProfileDist = (docFileIds: string[]) =>
    post<{ dataList: ChunkProfileDist[] }>('/dataset/selectDocProfDist.do', {
      docFileIdList: docFileIds.map((docFileId) => ({ docFileId })),
    })

  /** 미배정 문서 목록 (판정 실행 대상, 최대 CHUNK_PROFILE_JUDGE_BATCH_MAX 건) */
  const fetchUnassignedDocList = () =>
    post<ChunkProfileResult<ChunkProfileDocJudge[]>>('/chunkProfile/selectUnassignedDocList.do', {})

  /** 미배정 문서 판정 실행 — 대상은 서버가 다시 고른다. 1~2분 걸릴 수 있다 */
  const fetchRunDocProfile = () =>
    post<ChunkProfileResult<ChunkProfileDocJudgeRun>>('/chunkProfile/runDocProfile.do', {})

  return {
    fetchUnassignedDocList,
    fetchRunDocProfile,
    fetchChunkProfileSummary,
    fetchChunkProfileList,
    fetchSaveChunkProfile,
    fetchUpdateChunkProfileOrder,
    fetchChunkProfileReindexImpact,
    fetchRequestChunkProfileReindex,
    fetchChunkProfileDocMetric,
    fetchAssignDocChunkProfile,
    fetchResetDocChunkProfile,
    fetchDocChunkProfileDist,
  }
}
