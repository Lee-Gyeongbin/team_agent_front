<template>
  <div class="chat-policy-limit">
    <div class="prompt-box">
      <!-- 헤더 -->
      <div class="prompt-box-header">
        <div class="prompt-box-title">
          <span class="prompt-box-name">사용 기준 설정</span>
          <span class="prompt-box-sub"
            >사용자·조직 단위 한도를 설정합니다. 모델별 한도는 모델 설정에서 지정합니다.</span
          >
        </div>
        <div class="chat-policy-limit-header-actions">
          <UiButton
            variant="outline"
            size="md"
            @click="onCancel"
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
      </div>

      <div class="chat-policy-limit-section">
        <div class="chat-policy-limit-section-title">사용량 제한</div>

        <div class="chat-policy-limit-fields-wide">
          <!-- 사용자당 일일 요청 한도 -->
          <div class="chat-policy-limit-field">
            <label class="chat-policy-limit-label">사용자당 일일 요청 한도</label>
            <UiInput
              v-model="localData.dayUserLmt"
              number-only
              size="sm"
              desc="0 = 무제한"
            />
          </div>

          <!-- 조직 전체 월간 한도 -->
          <div class="chat-policy-limit-field">
            <label class="chat-policy-limit-label">조직 전체 월간 한도</label>
            <UiInput
              v-model="localData.monOrgLmt"
              number-only
              size="sm"
              desc="전체 조직의 월간 API 호출 제한"
            />
          </div>
        </div>
      </div>

      <!-- 구분선 -->
      <div class="prompt-box-divider" />

      <div class="chat-policy-limit-section">
        <div class="chat-policy-limit-section-title">입력·응답 길이</div>

        <div class="chat-policy-limit-fields">
          <!-- 최대 입력 토큰 -->
          <div class="chat-policy-limit-field">
            <label class="chat-policy-limit-label">최대 입력 토큰</label>
            <UiInput
              v-model="localData.maxInTokens"
              number-only
              size="sm"
              desc="사용자 입력 + 시스템 프롬프트 합산"
            />
          </div>

          <!-- 최소 응답 길이 -->
          <div class="chat-policy-limit-field">
            <label class="chat-policy-limit-label">최소 응답 길이</label>
            <UiInput
              v-model="localData.minRespLen"
              number-only
              size="sm"
              desc="너무 짧은 응답 방지 (토큰 수)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiInput } from '@leechanyong/ispark-ui'
import type { ChatPolicyLimitData } from '~/types/chat-policy'
import { useChatPolicyStore } from '~/composables/chat-policy/useChatPolicyStore'

const { limitData, handleSelectLimitData, handleSaveLimit } = useChatPolicyStore()

// 저장 시 화면에 없는 값(숨긴 컬럼)이 NULL로 덮이지 않도록 조회한 전체 데이터를 그대로 보낸다
const localData = ref<ChatPolicyLimitData>({ ...limitData.value })

// 최신값 반영
onMounted(async () => {
  await handleSelectLimitData()
  localData.value = { ...limitData.value }
})

// 취소 (원래 데이터로 복원)
const onCancel = () => {
  localData.value = { ...limitData.value }
}

// 저장
const onSave = () => {
  handleSaveLimit(localData.value)
}
</script>
