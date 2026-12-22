<!--
  [비활성] 프롬프트 > 토큰/응답 제한 탭 (PromptLimitUsage): 챗봇 사용 정책 > 사용 기준 / 모델 설정으로 이동·통합되어 화면에서 제외.
  컨펌 후 삭제 또는 복원. 원본 라벨 주석은 제거함 (git HEAD 참고).

<template>
  <div class="prompt-limit-section">
    <div class="prompt-limit-section-title">사용량 제한</div>

    <div class="prompt-limit-fields-wide">
      <div class="prompt-limit-field">
        <label class="prompt-limit-label">사용자당 일일 요청 한도</label>
        <UiInput
          :model-value="modelValue.dayUserLmt"
          number-only
          size="sm"
          desc="0 = 무제한"
          @update:model-value="onUpdate('dayUserLmt', $event)"
        />
      </div>

      <div class="prompt-limit-field">
        <label class="prompt-limit-label">조직 전체 월간 한도</label>
        <UiInput
          :model-value="modelValue.monOrgLmt"
          number-only
          size="sm"
          desc="전체 조직의 월간 API 호출 제한"
          @update:model-value="onUpdate('monOrgLmt', $event)"
        />
      </div>

      <div class="prompt-limit-field">
        <label class="prompt-limit-label">Rate Limit (분당 요청)</label>
        <UiInput
          :model-value="modelValue.rateLmtRpm"
          number-only
          size="sm"
          desc="남용 방지를 위한 속도 제한"
          @update:model-value="onUpdate('rateLmtRpm', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiInput } from '@leechanyong/ispark-ui'
import type { ChatPolicyLimitData } from '~/types/chat-policy'

interface Props {
  modelValue: ChatPolicyLimitData
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: ChatPolicyLimitData]
}>()

const onUpdate = (key: keyof ChatPolicyLimitData, value: number) => {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}
</script>
-->
