import { usePromptApi } from '~/composables/prompt/usePromptApi'
import type {
  SystemPrompt,
  PromptTemplate,
  PromptVersion,
  PromptVersionStats,
  ErrorMessageData,
  PromptAgent,
  PromptAppAgt,
} from '~/types/prompt'

const {
  fetchSystemPromptList,
  fetchSaveSystemPrompt,
  fetchDeleteSystemPrompt,
  fetchTemplateList,
  fetchSaveTemplate,
  fetchDeleteTemplate,
  fetchVersionList,
  fetchRestoreVersion,
  fetchErrorMessageData,
  fetchSaveErrorMessage,
} = usePromptApi()

/** 시스템 프롬프트 상태 변수 */
const systemPromptList = ref<SystemPrompt[]>([])
const agentList = ref<PromptAgent[]>([])
const promptAppAgtList = ref<PromptAppAgt[]>([])
const applyAgentOptions = computed(() =>
  agentList.value.map((agent) => ({
    label: agent.agentNm,
    value: String(agent.agentId),
  })),
)
const templateList = ref<PromptTemplate[]>([])

const settingForm = ref<Partial<SystemPrompt>>({})

const emptySettingForm: Partial<SystemPrompt> = {
  promptId: '',
  promptName: '',
  promptTypeCd: '',
  content: '',
  applyLlmYn: 'Y',
  priority: 1,
}

/** settingForm 초기화 */
const resetSettingForm = () => {
  settingForm.value = { ...emptySettingForm }
}

/** 시스템 프롬프트 목록 조회 */
const handleSelectSystemPromptList = async () => {
  try {
    const response = await fetchSystemPromptList()
    systemPromptList.value = response.dataList ?? []
    agentList.value = response.agentList ?? []
    promptAppAgtList.value = response.promptAppAgtList ?? []
    resetSettingForm()
  } catch {
    openToast({
      message: '시스템 프롬프트 조회 실패',
      type: 'error',
    })
  }
}

/** 시스템 프롬프트 저장 */
const handleSaveSystemPrompt = async (prompt: Partial<SystemPrompt>) => {
  const valid = validateSystemPrompt(prompt)
  if (!valid.valid) {
    openToast({
      message: valid.message,
      type: 'error',
    })
    return
  }
  openConfirm({
    title: '프롬프트 저장',
    message: '프롬프트를 저장하시겠습니까?',
    onConfirm: async () => {
      try {
        const targetPromptId = prompt.promptId ?? ''
        const payloadPromptAppAgtList = promptAppAgtList.value.filter((item) => item.promptId === targetPromptId)
        await fetchSaveSystemPrompt(prompt, payloadPromptAppAgtList)
        await handleSelectSystemPromptList()
        openToast({
          message: '시스템 프롬프트가 저장되었습니다.',
          type: 'success',
        })
      } catch {
        openToast({
          message: '시스템 프롬프트 저장 실패',
          type: 'error',
        })
      }
    },
  })
}

/** 시스템 프롬프트 유효성 검사 */
const validateSystemPrompt = (prompt: Partial<SystemPrompt>) => {
  if (isEmpty(prompt.promptName)) {
    return { valid: false, message: '프롬프트 명을 입력해주세요.' }
  }
  if (isEmpty(prompt.promptTypeCd)) {
    return { valid: false, message: '프롬프트 유형을 선택해주세요.' }
  }
  if (isEmpty(prompt.content)) {
    return { valid: false, message: '시스템 프롬프트를 입력해주세요.' }
  }
  if (isEmpty(prompt.applyLlmYn)) {
    return { valid: false, message: 'LLM 적용 여부를 선택해주세요.' }
  }
  return { valid: true, message: '' }
}

/** 시스템 프롬프트 삭제 */
const handleDeleteSystemPrompt = async (prompt: SystemPrompt) => {
  openConfirm({
    title: '프롬프트 삭제',
    message: '프롬프트를 삭제하시겠습니까?',
    onConfirm: async () => {
      try {
        await fetchDeleteSystemPrompt(prompt)
        await handleSelectSystemPromptList()
        openToast({
          message: '프롬프트가 삭제되었습니다.',
          type: 'success',
        })
      } catch {
        openToast({ message: '시스템 프롬프트 삭제 실패', type: 'error' })
      }
    },
  })
}

/** 시스템 프롬프트 활성/비활성 토글 */
const handleToggleSystemPrompt = async (prompt: Partial<SystemPrompt>) => {
  try {
    const targetPromptId = prompt.promptId ?? ''
    const payloadPromptAppAgtList = promptAppAgtList.value.filter((item) => item.promptId === targetPromptId)
    await fetchSaveSystemPrompt(prompt, payloadPromptAppAgtList)
    await handleSelectSystemPromptList()
    openToast({ message: '프롬프트 활성화 상태가 변경되었습니다.', type: 'success' })
  } catch {
    openToast({ message: '프롬프트 활성화 상태 변경 실패', type: 'error' })
  }
}

/** START 템플릿 조회 TODO  : 기획 확정 뒤 구현 필요 */
const handleSelectTemplateList = async () => {
  const res = await fetchTemplateList()
  templateList.value = res.list
}

const handleSaveTemplate = async (template: Partial<PromptTemplate>) => {
  await fetchSaveTemplate(template)
  await handleSelectTemplateList()
}

const handleDeleteTemplate = async (id: string) => {
  await fetchDeleteTemplate(id)
  await handleSelectTemplateList()
}
/** END 템플릿 조회 TODO  : 기획 확정 뒤 구현 필요 */

// ===== 버전 관리 =====
const versionList = ref<PromptVersion[]>([])
const versionStats = ref<PromptVersionStats>({ totalVersions: 0, monthlyUpdates: 0, lastChangeDays: 0 })

const handleSelectVersionList = async () => {
  const res = await fetchVersionList()
  versionList.value = res.list
  versionStats.value = res.stats
}

const handleRestoreVersion = async (id: string) => {
  await fetchRestoreVersion(id)
  await handleSelectVersionList()
}

// ===== 오류 메시지 =====
const errorMessageData = ref<ErrorMessageData>({
  responseErrors: [],
  inputErrors: [],
  apiErrors: [],
})

const handleSelectErrorMessageData = async () => {
  const res = await fetchErrorMessageData()
  errorMessageData.value = res.data
}

const handleSaveErrorMessage = async (data: Partial<ErrorMessageData>) => {
  const res = await fetchSaveErrorMessage(data)
  errorMessageData.value = res.data
}

export const usePromptStore = () => {
  return {
    systemPromptList,
    settingForm,
    agentList,
    applyAgentOptions,
    promptAppAgtList,
    resetSettingForm,
    handleSelectSystemPromptList,
    handleSaveSystemPrompt,
    handleDeleteSystemPrompt,
    handleToggleSystemPrompt,
    templateList,
    handleSelectTemplateList,
    handleSaveTemplate,
    handleDeleteTemplate,
    versionList,
    versionStats,
    handleSelectVersionList,
    handleRestoreVersion,
    errorMessageData,
    handleSelectErrorMessageData,
    handleSaveErrorMessage,
  }
}
