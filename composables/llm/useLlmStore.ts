import { useLlmApi } from '~/composables/llm/useLlmApi'
import { useRoleManageApi } from '~/composables/role-manage/useRoleManageApi'
import type { LlmModel } from '~/types/llm'
import type { RoleItem } from '~/types/role-manage'

const { fetchRoleList } = useRoleManageApi()
const { fetchLlmList, fetchProviderOptions, fetchSaveLlm, fetchDeleteLlm, fetchUpdateLlmOrder } = useLlmApi()

const llmList = ref<LlmModel[]>([])
const providerOptions = ref<{ label: string; value: string }[]>([])
const roleOptions = ref<RoleItem[]>([])
const isSettingOpen = ref(false)
const llmListBeforeDrag = ref<LlmModel[]>([]) // 드래그 시작 시점 순서 (취소 시 복원용)

/** 모델 목록 조회 */
const handleSelectLlmList = async () => {
  try {
    const response = await fetchLlmList()
    llmList.value = response.dataList ?? []
  } catch {
    openAlert({ message: '모델 목록 조회 실패' })
  }
}

/** Provider 옵션 조회 (모달 오픈 시 호출) */
const handleFetchProviderOptions = async () => {
  try {
    const res = await fetchProviderOptions()
    providerOptions.value = (res.dataList ?? []).map((p) => ({
      label: p.providerName,
      value: p.providerId,
    }))
  } catch {
    openAlert({ message: 'Provider 목록 조회 실패' })
  }
}

/** 권한그룹 옵션 조회 (모달 오픈 시 호출, 사용 중인 그룹만) */
const handleFetchRoleOptions = async () => {
  try {
    roleOptions.value = (await fetchRoleList()).filter((role) => role.useYn === 'Y')
  } catch {
    openAlert({ message: '권한그룹 목록 조회 실패' })
  }
}

/** 모델 저장 유효성 검사 (editingModelId: 수정 시 제외할 모델의 modelId) */
const validateSaveLlm = (model: Partial<LlmModel>, editingModelId?: string) => {
  const valid = { valid: true, message: '' }
  if (!model.modelName) {
    valid.valid = false
    valid.message = '모델명을 입력해주세요.'
    return valid
  }
  if (!model.modelId) {
    valid.valid = false
    valid.message = '모델ID를 입력해주세요.'
    return valid
  }
  const isDuplicate = llmList.value.some((m) => m.modelId === model.modelId && m.modelId !== editingModelId)
  if (isDuplicate) {
    valid.valid = false
    valid.message = '이미 존재하는 모델ID입니다.'
    return valid
  }
  if (!model.providerId) {
    valid.valid = false
    valid.message = 'Provider를 선택해주세요.'
    return valid
  }
  if (!model.apiUrl) {
    valid.valid = false
    valid.message = 'API URL을 입력해주세요.'
    return valid
  }
  if (!model.apiKey && model.apiKeyYn !== 'Y') {
    valid.valid = false
    valid.message = 'API Key를 입력해주세요.'
    return valid
  }
  return valid
}

/** 모델 저장 (editingModelId: 수정 시 현재 모델의 modelId, 추가 시 생략) */
const handleSaveLlm = async (model: Partial<LlmModel>, editingModelId?: string) => {
  const { valid, message } = validateSaveLlm(model, editingModelId)
  if (!valid) {
    openToast({ message })
    return
  }
  openConfirm({
    message: '모델을 저장하시겠습니까?',
    onConfirm: async () => {
      try {
        const res = await fetchSaveLlm(model)
        if (res.result === 'FAIL') {
          openAlert({ message: res.msg || '모델 저장 실패' })
          return
        }
        await handleSelectLlmList()
        isSettingOpen.value = false
        openAlert({ message: '모델이 저장되었습니다.' })
      } catch {
        openAlert({ message: '모델 저장 실패' })
      }
    },
  })
}

/** 모델 완전 삭제 */
const handleDeleteLlm = async (modelId: string) => {
  openConfirm({
    message: '모델을 삭제하시겠습니까?',
    onConfirm: async () => {
      try {
        await fetchDeleteLlm(modelId)
        await handleSelectLlmList()
        openAlert({ message: '모델이 삭제되었습니다.' })
      } catch {
        openAlert({ message: '모델 삭제 실패' })
      }
    },
  })
}

/** 모델 드래그 시작 시 순서 저장 (취소 시 복원용) */
const onLlmDragStart = () => {
  llmListBeforeDrag.value = [...llmList.value]
}

/** 모델 순서 업데이트 */
const handleUpdateLlmOrder = async (orderList: { modelId: string; sortOrder: number }[]) => {
  openConfirm({
    message: '모델 순서를 변경하시겠습니까?',
    onConfirm: async () => {
      await fetchUpdateLlmOrder(orderList)
      await handleSelectLlmList()
      openToast({ message: '모델 순서가 변경되었습니다.' })
    },
    onCancel: () => {
      llmList.value = [...llmListBeforeDrag.value]
    },
  })
}

/** 모델 활성화 상태 변경 */
const handleToggleActive = async (model: Partial<LlmModel>) => {
  const { valid, message } = validateSaveLlm(model, model.modelId)
  if (!valid) {
    openToast({ message })
    return
  }
  try {
    const res = await fetchSaveLlm(model)
    if (res.result === 'FAIL') {
      openToast({ message: res.msg || '모델 활성화 상태 변경 실패' })
      return
    }
    await handleSelectLlmList()
    openToast({ message: '모델 활성화 상태가 변경되었습니다.' })
  } catch {
    openToast({ message: '모델 활성화 상태 변경 실패' })
  }
}

export const useLlmStore = () => {
  return {
    llmList,
    providerOptions,
    roleOptions,
    isSettingOpen,
    handleSelectLlmList,
    handleFetchProviderOptions,
    handleFetchRoleOptions,
    handleSaveLlm,
    handleDeleteLlm,
    handleUpdateLlmOrder,
    handleToggleActive,
    onLlmDragStart,
  }
}
