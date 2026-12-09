import type { InqAnsr, InqComposer, InqFile, InqItem, InqManageSaveField, InqRow } from '~/types/inq'
import { INQ_MANAGE_MENU_PATH } from '~/types/inq'
import { useInqManageApi } from '~/composables/inq-manage/useInqManageApi'
import { useFileStore } from '~/composables/com/useFileStore'
import { useDetailNav } from '~/composables/com/useDetailNav'
import {
  getInqErrorMessage,
  getInqOrderNo,
  INQ_ANSWER_HTML_PREFIX,
  toInqAnswerHtml,
  toInqOptions,
} from '~/utils/inq/inqUtil'

const {
  fetchSelectInqManageCodeInfo,
  fetchSelectInqManageList,
  fetchDownloadInqManageExcel,
  fetchSelectInqManageDetail,
  fetchDeleteInqManage,
  fetchSaveInqManageStatus,
  fetchSaveInqManageAnsr,
  fetchInqManageFileDownloadUrl,
  fetchInqManageFilePreview,
} = useInqManageApi()

/** 문의하기 관리(/inq-manage) 스토어 */
export const useInqManageStore = () => {
  const { canFunc } = usePermission()
  const { handleDownloadByUrl } = useFileStore()

  // ==============================
  // 상태
  // ==============================
  const inqList = ref<InqRow[]>([])
  const totalCount = ref(0)
  const currentPage = ref(1)
  const searchKeyword = ref('')
  const searchCatCd = ref('')
  const searchStatusCd = ref('')
  const isLoading = ref(false)
  const errorMessage = ref('')

  const catOptions = ref<{ label: string; value: string }[]>([])
  const statusOptions = ref<{ label: string; value: string }[]>([])
  /** 처리상태 코드 ID → 배지 구분값 — 배지 색 판단에 쓴다 */
  const statusFlagMap = ref<Record<string, string | null>>({})
  /** 서버가 내려주는 정책값·구분 코드 (화면에 하드코딩하지 않는다) */
  const waitingStatusCd = ref('')
  const pageSize = ref(0)

  const isDetailOpen = ref(false)
  const selectedInq = ref<InqItem | null>(null)
  const inqFiles = ref<InqFile[]>([])
  const inqAnswers = ref<InqAnsr[]>([])
  /** 답변 수정 중인 입력 상태 */
  const composer = ref<InqComposer | null>(null)
  /** 새 관리자 답변 입력값 — 답변 등록창은 항상 떠 있다 */
  const answerDraft = ref('')
  const statusDraft = ref('')

  // ==============================
  // 계산값
  // ==============================
  const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / (pageSize.value || 1))))
  const listCatOptions = computed(() => [{ label: '전체', value: '' }, ...catOptions.value])
  const listStatusOptions = computed(() => [{ label: '전체', value: '' }, ...statusOptions.value])
  /** 관리자 선택지 표시 순서 — 처리 순서대로 접수 → 답변완료 */
  const ADMIN_STATUS_FLAG_ORDER = ['RECEIVED', 'DONE']
  /** 관리자가 선택할 수 있는 처리상태 — 문의는 제외하고 접수·답변완료를 항상 보여준다 */
  const adminStatusOptions = computed(() =>
    statusOptions.value
      .filter((o) => o.value !== waitingStatusCd.value)
      .sort(
        (a, b) =>
          ADMIN_STATUS_FLAG_ORDER.indexOf(getStatusFlag(a.value) ?? '') -
          ADMIN_STATUS_FLAG_ORDER.indexOf(getStatusFlag(b.value) ?? ''),
      ),
  )
  const orderedAnswers = computed(() => inqAnswers.value.filter((answer) => answer.depth === 1))
  const isSearching = computed(() => !!(searchKeyword.value.trim() || searchCatCd.value || searchStatusCd.value))
  const emptyTitle = computed(() => (isSearching.value ? '검색 결과가 없습니다.' : '등록된 문의 내역이 없습니다.'))

  /** 메뉴 기능 권한(답변·상태 변경·삭제) */
  const hasFunc = computed(() => canFunc(INQ_MANAGE_MENU_PATH))
  /**
   * 문의·접수·답변완료일 때 처리상태를 바꿀 수 있다 (서버 updateInqStatus와 같은 기준)
   * 사용하지 않는 코드(예: 삭제된 004)는 바꾸지 않는다
   */
  const canSaveStatus = computed(
    () => hasFunc.value && ['WAITING', 'RECEIVED', 'DONE'].includes(getStatusFlag(selectedInq.value?.statusCd) ?? ''),
  )

  // ==============================
  // 옵션 조회
  // ==============================
  const handleSelectInqManageOptions = async () => {
    try {
      const info = await fetchSelectInqManageCodeInfo()
      catOptions.value = toInqOptions(info.catList)
      statusOptions.value = toInqOptions(info.statusList)
      statusFlagMap.value = Object.fromEntries(info.statusList.map((c) => [c.codeId, c.flag]))
      waitingStatusCd.value = info.waitingStatusCd ?? ''
      pageSize.value = info.pageSize
    } catch (error) {
      console.error(error)
      openToast({ message: '구분·상태 목록을 불러오지 못했습니다.', type: 'error' })
    }
  }

  // ==============================
  // 목록
  // ==============================
  const handleSelectInqManageList = async () => {
    errorMessage.value = ''
    isLoading.value = true
    try {
      const res = await fetchSelectInqManageList({
        pageIndex: currentPage.value,
        searchKeyword: searchKeyword.value.trim() || undefined,
        catCd: searchCatCd.value || undefined,
        statusCd: searchStatusCd.value || undefined,
      })
      inqList.value = res.dataList ?? []
      totalCount.value = Number(res.totalCnt ?? 0)
    } catch (error) {
      inqList.value = []
      errorMessage.value = getInqErrorMessage(error, '문의사항을 불러오지 못했습니다.')
      console.error(error)
    } finally {
      isLoading.value = false
    }
  }

  /** 엑셀 다운로드 (현재 조회 조건의 전체 목록, 문의 내용·답변·처리상태 포함) */
  const onDownloadInqManageExcel = async () => {
    try {
      await fetchDownloadInqManageExcel({
        searchKeyword: searchKeyword.value.trim() || undefined,
        catCd: searchCatCd.value || undefined,
        statusCd: searchStatusCd.value || undefined,
      })
    } catch (error) {
      openToast({ message: getInqErrorMessage(error, '엑셀 다운로드 중 오류가 발생했습니다.'), type: 'error' })
      console.error(error)
    }
  }

  /** 처리상태 코드 → 배지 구분값 */
  const getStatusFlag = (statusCd?: string | null) => statusFlagMap.value[statusCd ?? ''] ?? null

  const getInqManageOrderLabel = (row: InqRow) =>
    getInqOrderNo(inqList.value, row, totalCount.value, currentPage.value, pageSize.value)

  // ==============================
  // 상세
  // ==============================
  /** resetInput: 다른 문의를 열 때 true — 작성 중인 답변·수정 입력을 비운다 */
  const handleSelectInqManageDetail = async (inqId: string, resetInput = false) => {
    try {
      const res = await fetchSelectInqManageDetail(inqId)
      selectedInq.value = res.data
      inqFiles.value = res.files ?? []
      inqAnswers.value = res.answers ?? []
      statusDraft.value = ''
      if (resetInput) {
        composer.value = null
        answerDraft.value = ''
      }
      isDetailOpen.value = true
    } catch (error) {
      openToast({ message: getInqErrorMessage(error, '문의사항 상세 조회 중 오류가 발생했습니다.'), type: 'error' })
      console.error(error)
    }
  }

  const onOpenInqManageDetail = async (row: Pick<InqRow, 'inqId'>) => {
    await handleSelectInqManageDetail(row.inqId, true)
  }

  // 이전글·다음글 — 다른 문의를 열면 작성 중인 답변 입력은 비워진다 (목록에서 다른 행을 연 것과 같음)
  const {
    hasPrev: hasPrevInq,
    hasNext: hasNextInq,
    onMove: onMoveInq,
  } = useDetailNav({
    list: inqList,
    currentPage,
    totalPages,
    selectedId: () => selectedInq.value?.inqId,
    getId: (item) => item.inqId,
    reloadList: handleSelectInqManageList,
    openDetail: (item) => onOpenInqManageDetail(item),
  })

  const onCloseInqManageDetail = () => {
    isDetailOpen.value = false
    composer.value = null
    answerDraft.value = ''
  }

  const onDeleteInqManage = async () => {
    const item = selectedInq.value
    if (!item || !hasFunc.value) return
    const confirmed = await openConfirm({
      title: '문의사항 삭제',
      message: `'${item.title}'을(를) 삭제하시겠습니까? 삭제한 내용은 복구할 수 없습니다.`,
      confirmText: '삭제',
    })
    if (!confirmed) return
    try {
      await fetchDeleteInqManage(item.inqId)
      isDetailOpen.value = false
      selectedInq.value = null
      openToast({ message: '문의사항을 삭제했습니다.' })
      await handleSelectInqManageList()
    } catch (error) {
      openToast({ message: getInqErrorMessage(error, '문의사항 삭제 중 오류가 발생했습니다.'), type: 'error' })
      console.error(error)
    }
  }

  // ==============================
  // 저장 (패널 하단) — 관리자 답변, 답변이 없으면 고른 처리상태
  // ==============================
  const isSavingAnswer = ref(false)

  const onChangeAnswerDraft = (text: string) => {
    answerDraft.value = text
  }

  /**
   * 저장 전 확인 — 문제가 있으면 안내 토스트를 띄우고 포커스할 칸을 돌려준다
   * - 답변완료를 골랐는데 답변이 비어 있고 등록된 답변도 없으면 → 답변 칸
   * - 문의 상태에서 답변만 쓰고 처리상태를 안 바꿨으면 → 처리상태
   * - 접수 상태(그대로 두거나 접수를 고름)에서 답변을 썼으면 → 처리상태
   *   (답변을 등록하면 서버가 답변완료로 바꾸므로 답변완료를 고르게 한다)
   * - 답변 없이 지금과 같은 처리상태를 골랐으면 → 처리상태 (바뀌는 것이 없다)
   * 답변 없이 처리상태만 접수로 바꾸는 것은 허용한다
   */
  const validateInqManageSave = (
    text: string,
    statusFlag: string | null,
    isSameStatus: boolean,
  ): InqManageSaveField | null => {
    if (!text && !statusFlag) {
      openToast({ message: '답변 내용을 입력하거나 처리상태를 선택해주세요.', type: 'warning' })
      return 'answer'
    }
    if (!text && isSameStatus) {
      openToast({ message: '현재와 같은 처리상태입니다.\n다른 처리상태를 선택해주세요.', type: 'warning' })
      return 'status'
    }
    // 이미 등록된 답변이 있으면(답변완료 → 접수로 되돌린 문의) 처리상태만 답변완료로 바꿀 수 있다
    if (!text && statusFlag === 'DONE' && !inqAnswers.value.length) {
      openToast({ message: '답변 내용을 입력해주세요.', type: 'warning' })
      return 'answer'
    }
    const isReceived = getStatusFlag(selectedInq.value?.statusCd) === 'RECEIVED'
    if (text && canSaveStatus.value && !statusFlag && !isReceived) {
      openToast({ message: '처리상태가 변경되지 않았습니다.\n처리상태를 변경해주세요.', type: 'warning' })
      return 'status'
    }
    if (text && canSaveStatus.value && (statusFlag ?? 'RECEIVED') !== 'DONE') {
      openToast({ message: "답변을 저장하려면\n처리상태를 '답변완료'로 선택해주세요.", type: 'warning' })
      return 'status'
    }
    return null
  }

  /**
   * 답변을 입력했으면 관리자 답변을 등록한다 (서버가 처리상태를 답변완료로 바꾼다)
   * 답변 없이 처리상태만 골랐으면 처리상태만 저장한다
   * @returns 확인에 걸려 저장하지 않았으면 포커스할 칸
   */
  const onSaveInqManage = async (): Promise<InqManageSaveField | null> => {
    const item = selectedInq.value
    if (!item || !hasFunc.value || isSavingAnswer.value) return null
    const text = answerDraft.value.trim()
    const status = canSaveStatus.value
      ? adminStatusOptions.value.find((option) => option.value === statusDraft.value)
      : undefined
    const invalidField = validateInqManageSave(
      text,
      status ? getStatusFlag(status.value) : null,
      status?.value === item.statusCd,
    )
    if (invalidField) return invalidField
    isSavingAnswer.value = true
    try {
      if (text) {
        await fetchSaveInqManageAnsr({ inqId: item.inqId, content: INQ_ANSWER_HTML_PREFIX + text })
      } else if (status) {
        await fetchSaveInqManageStatus(item.inqId, status.value)
      }
      answerDraft.value = ''
      openToast({ message: '저장되었습니다.' })
      await Promise.all([handleSelectInqManageList(), handleSelectInqManageDetail(item.inqId)])
    } catch (error) {
      openToast({ message: getInqErrorMessage(error, '저장 중 오류가 발생했습니다.'), type: 'error' })
      console.error(error)
    } finally {
      isSavingAnswer.value = false
    }
    return null
  }

  // ==============================
  // 답변 수정
  // ==============================

  const onStartEditAnsr = (a: InqAnsr) => {
    composer.value = { mode: 'edit', targetId: a.ansrId, text: toInqAnswerHtml(a.content) }
  }

  const onChangeComposerText = (text: string) => {
    if (composer.value) composer.value = { ...composer.value, text }
  }

  const onCancelComposer = () => {
    composer.value = null
  }

  /** 답변 수정 저장 — 처리상태를 다른 값으로 골라 두었으면 처리상태도 같이 저장한다 */
  const onSaveComposer = async () => {
    const item = selectedInq.value
    const c = composer.value
    if (!item || !c || !hasFunc.value || isSavingAnswer.value) return
    const text = c.text.trim()
    if (!text) {
      openToast({ message: '내용을 입력해주세요.', type: 'warning' })
      return
    }
    const status = canSaveStatus.value
      ? adminStatusOptions.value.find((option) => option.value === statusDraft.value && option.value !== item.statusCd)
      : undefined
    isSavingAnswer.value = true
    try {
      await fetchSaveInqManageAnsr({
        inqId: item.inqId,
        ansrId: c.targetId,
        content: INQ_ANSWER_HTML_PREFIX + text,
      })
      if (status) {
        await fetchSaveInqManageStatus(item.inqId, status.value)
      }
      composer.value = null
      openToast({ message: '저장되었습니다.' })
      await Promise.all([handleSelectInqManageList(), handleSelectInqManageDetail(item.inqId)])
    } catch (error) {
      openToast({ message: getInqErrorMessage(error, '답변 저장 중 오류가 발생했습니다.'), type: 'error' })
      console.error(error)
    } finally {
      isSavingAnswer.value = false
    }
  }

  // ==============================
  // 첨부파일 다운로드
  // ==============================
  const onDownloadInqManageFile = async (file: InqFile) => {
    try {
      const res = await fetchInqManageFileDownloadUrl(file.inqFileId)
      if (!handleDownloadByUrl(String(res.url ?? ''))) {
        openToast({ message: '파일을 찾을 수 없습니다.', type: 'error' })
      }
    } catch (error) {
      openToast({ message: getInqErrorMessage(error, '파일 다운로드 중 오류가 발생했습니다.'), type: 'error' })
      console.error(error)
    }
  }

  return {
    // 목록
    inqList,
    totalCount,
    totalPages,
    currentPage,
    searchKeyword,
    searchCatCd,
    searchStatusCd,
    isLoading,
    errorMessage,
    emptyTitle,
    listCatOptions,
    listStatusOptions,
    handleSelectInqManageOptions,
    handleSelectInqManageList,
    getInqManageOrderLabel,
    getStatusFlag,
    pageSize,
    onDownloadInqManageExcel,
    // 상세
    isDetailOpen,
    selectedInq,
    inqFiles,
    orderedAnswers,
    composer,
    answerDraft,
    statusDraft,
    adminStatusOptions,
    canSaveStatus,
    hasFunc,
    onOpenInqManageDetail,
    hasPrevInq,
    hasNextInq,
    onMoveInq,
    onCloseInqManageDetail,
    onDeleteInqManage,
    onChangeAnswerDraft,
    onSaveInqManage,
    isSavingAnswer,
    onStartEditAnsr,
    onChangeComposerText,
    onCancelComposer,
    onSaveComposer,
    onDownloadInqManageFile,
    fetchInqManageFilePreview,
  }
}
