<template>
  <UiDrawer
    :open="isOpen"
    :title="model ? 'LLM 모델 수정' : 'LLM 모델 추가'"
    position="right"
    width="680px"
    :close-on-overlay-click="false"
    :confirm-before-close="false"
    :show-fullscreen="false"
    :show-resize="false"
    :resizable="false"
    @update:open="(v) => !v && $emit('close')"
  >
    <div
      ref="formRef"
      class="com-setting-form"
    >
      <LlmSettingBasic
        :key="sectionKey"
        v-model="basicForm"
        :model-id-disabled="!!model"
      />
      <LlmSettingApiParam
        :key="sectionKey"
        v-model="apiParamForm"
      />
      <LlmSettingUsage
        :key="sectionKey"
        v-model="usageForm"
      />
      <LlmSettingAccess
        :key="sectionKey"
        v-model="roleIdArr"
        :role-options="roleOptions"
      />
    </div>

    <template #footer>
      <div class="modal-side-footer">
        <UiButton
          variant="line-secondary"
          size="md"
          @click="$emit('close')"
        >
          취소
        </UiButton>
        <UiButton
          variant="primary"
          size="md"
          @click="onSave"
        >
          저장
        </UiButton>
      </div>
    </template>
  </UiDrawer>
</template>

<script setup lang="ts">
import { UiDrawer } from '@leechanyong/ispark-ui'
import type { LlmModel } from '~/types/llm'
import { LLM_ADMIN_ROLE_ID } from '~/types/llm'

const { roleOptions, handleFetchProviderOptions, handleFetchRoleOptions } = useLlmStore()
const { canRead } = usePermission()

interface Props {
  isOpen: boolean
  model: LlmModel | null
}

const props = defineProps<Props>()

const emit = defineEmits<{
  close: []
  save: [form: Partial<LlmModel>]
}>()

/** 기본 설정 */
const defaultBasic = (): {
  modelName: string
  modelId: string
  providerId: string
  version: string
  useYn: 'Y' | 'N'
  ctxtWin: number
  description: string
} => ({
  modelName: '',
  modelId: '',
  providerId: '',
  version: '',
  useYn: 'Y',
  ctxtWin: 128000,
  description: '',
})
const defaultApiParam = () => ({
  apiUrl: '',
  apiKey: '',
  apiKeyYn: 'N',
  tmoSec: 0,
  retryCnt: 0,
  temperature: 0.1,
  maxTokens: 4096,
  topP: 0.9,
  custHeaders: '',
})
const defaultUsage = () => ({
  inputCost: 0,
  outputCost: 0,
  dayReqLmt: 0,
  rpmLimit: 0,
  tpmLimit: 0,
  dayCostLmt: 0,
})

const formRef = ref<HTMLElement | null>(null)
const sectionKey = ref(0)
const basicForm = ref(defaultBasic())
const apiParamForm = ref(defaultApiParam())
const usageForm = ref(defaultUsage())
const roleIdArr = ref<string>(LLM_ADMIN_ROLE_ID)

// 모달 열릴 때 폼 초기화 및 Provider 옵션 fetch
watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    handleFetchProviderOptions()
    // 권한그룹 조회 권한이 없으면 역할 목록을 불러오지 않는다 (서버도 같은 권한으로 막는다)
    if (canRead('/role-manage')) handleFetchRoleOptions()
    if (props.model) {
      const m = props.model
      basicForm.value = {
        modelName: m.modelName,
        modelId: m.modelId,
        providerId: m.providerId,
        version: m.version,
        useYn: m.useYn === 'Y' ? 'Y' : 'N',
        ctxtWin: m.ctxtWin,
        description: m.description,
      }
      apiParamForm.value = {
        apiUrl: m.apiUrl,
        apiKey: '',
        apiKeyYn: m.apiKeyYn || 'N',
        tmoSec: m.tmoSec,
        retryCnt: m.retryCnt,
        temperature: m.temperature,
        maxTokens: m.maxTokens,
        topP: m.topP,
        custHeaders: m.custHeaders,
      }
      usageForm.value = {
        inputCost: m.inputCost,
        outputCost: m.outputCost,
        dayReqLmt: m.dayReqLmt,
        rpmLimit: m.rpmLimit,
        tpmLimit: m.tpmLimit,
        dayCostLmt: m.dayCostLmt,
      }
      roleIdArr.value = m.roleIdArr || LLM_ADMIN_ROLE_ID
      nextTick(() => formRef.value?.closest('.ui-drawer-body')?.scrollTo(0, 0))
    } else {
      sectionKey.value += 1
      basicForm.value = defaultBasic()
      apiParamForm.value = defaultApiParam()
      usageForm.value = defaultUsage()
      roleIdArr.value = LLM_ADMIN_ROLE_ID
      nextTick(() => formRef.value?.closest('.ui-drawer-body')?.scrollTo(0, 0))
    }
  },
)

const onSave = () => {
  emit('save', {
    ...basicForm.value,
    ...apiParamForm.value,
    ...usageForm.value,
    roleIdArr: roleIdArr.value,
  })
}
</script>
