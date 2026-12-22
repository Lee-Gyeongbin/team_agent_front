<!--
  [비활성] 프롬프트 > 토큰/응답 제한 탭 (PromptLimitToken): 챗봇 사용 정책 > 사용 기준 / 모델 설정으로 이동·통합되어 화면에서 제외.
  컨펌 후 삭제 또는 복원. 원본 라벨 주석은 제거함 (git HEAD 참고).

<template>
  <div class="prompt-limit-section">
    <div class="prompt-limit-section-title">토큰 제한</div>

    <div class="prompt-limit-fields">
      <div class="prompt-limit-field">
        <label class="prompt-limit-label">최대 입력 토큰</label>
        <UiInput
          :model-value="modelValue.maxInTokens"
          number-only
          size="sm"
          desc="사용자 입력 + 시스템 프롬프트 합산"
          @update:model-value="onUpdate('maxInTokens', $event)"
        />
      </div>

      <div class="prompt-limit-field">
        <label class="prompt-limit-label">최대 출력 토큰</label>
        <UiInput
          :model-value="modelValue.maxOutTokens"
          number-only
          size="sm"
          desc="챗봇 응답 최대 길이"
          @update:model-value="onUpdate('maxOutTokens', $event)"
        />
      </div>

      <div class="prompt-limit-field">
        <label class="prompt-limit-label">컨텍스트 윈도우</label>
        <UiInput
          :model-value="modelValue.ctxtWin"
          number-only
          size="sm"
          desc="대화 이력 유지 범위"
          @update:model-value="onUpdate('ctxtWin', $event)"
        />
      </div>

      <div class="prompt-limit-field">
        <label class="prompt-limit-label is-warning">💡 예상 비용</label>
        <div class="prompt-limit-highlight is-yellow">현재 설정 기준 약 $0.15/요청 (GPT-4o 기준)</div>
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
