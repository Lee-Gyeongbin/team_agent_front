<!--
  [비활성] 프롬프트 > 토큰/응답 제한 탭 (PromptLimitQuality): 챗봇 사용 정책 > 사용 기준 / 모델 설정으로 이동·통합되어 화면에서 제외.
  컨펌 후 삭제 또는 복원. 원본 라벨 주석은 제거함 (git HEAD 참고).

<template>
  <div class="prompt-limit-section">
    <div class="prompt-limit-section-title">응답 품질 제어</div>

    <div class="prompt-limit-fields">
    <div class="prompt-limit-field">
      <label class="prompt-limit-label">최소 응답 길이</label>
      <UiInput
        :model-value="modelValue.minRespLen"
        number-only
        size="sm"
        desc="너무 짧은 응답 방지 (토큰 수)"
        @update:model-value="onUpdate('minRespLen', $event)"
      />
    </div>

    <div class="prompt-limit-field">
      <label class="prompt-limit-label">응답 타임아웃</label>
      <UiInput
        :model-value="modelValue.respTmo"
        number-only
        size="sm"
        desc="최대 대기 시간 (초)"
        @update:model-value="onUpdate('respTmo', $event)"
      />
    </div>

    <div class="prompt-limit-field">
      <label class="prompt-limit-label">재시도 횟수</label>
      <div class="prompt-limit-field-input">
        <UiSelect
          :model-value="String(modelValue.retryCnt)"
          :options="retryOptions"
          size="sm"
          @update:model-value="onUpdate('retryCnt', Number($event))"
        />
        <p class="prompt-limit-hint">오류 발생 시 재시도 횟수</p>
      </div>
    </div>

    <div class="prompt-limit-field">
      <label class="prompt-limit-label">스트리밍 응답</label>
      <div class="prompt-limit-field-input">
        <UiSelect
          :model-value="modelValue.streamYn === 'Y' ? 'true' : 'false'"
          :options="streamingOptions"
          size="sm"
          @update:model-value="onUpdateStreamYn($event)"
        />
        <p class="prompt-limit-hint">실시간 응답 스트리밍</p>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiInput, UiSelect } from '@leechanyong/ispark-ui'
import type { ChatPolicyLimitData } from '~/types/chat-policy'

interface Props {
  modelValue: ChatPolicyLimitData
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: ChatPolicyLimitData]
}>()

const retryOptions = [
  { label: '0', value: '0' },
  { label: '1', value: '1' },
  { label: '2', value: '2' },
  { label: '3', value: '3' },
  { label: '5', value: '5' },
]

const streamingOptions = [
  { label: '활성화', value: 'true' },
  { label: '비활성화', value: 'false' },
]

const onUpdate = (key: keyof ChatPolicyLimitData, value: number) => {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}

const onUpdateStreamYn = (value: string) => {
  emit('update:modelValue', { ...props.modelValue, streamYn: value === 'true' ? 'Y' : 'N' })
}
</script>
-->
