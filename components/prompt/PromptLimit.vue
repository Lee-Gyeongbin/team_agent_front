<!--
  [비활성] 프롬프트 > 토큰/응답 제한 탭 (PromptLimit): 챗봇 사용 정책 > 사용 기준 / 모델 설정으로 이동·통합되어 화면에서 제외.
  컨펌 후 삭제 또는 복원. 원본 라벨 주석은 제거함 (git HEAD 참고).

<template>
  <div class="prompt-limit">
    <div class="prompt-box">
      <div class="prompt-box-header">
        <div class="prompt-box-title">
          <span class="prompt-box-name">토큰 및 응답 제한 설정</span>
          <span class="prompt-box-sub">API 비용 관리와 응답 품질을 위한 제한을 설정합니다.</span>
        </div>
        <div class="prompt-limit-header-actions">
          <UiButton
            variant="line-secondary"
            size="md"
            @click="onReset"
          >
            기본값 복원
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

      <PromptLimitToken v-model="localData" />

      <div class="prompt-box-divider" />

      <PromptLimitUsage v-model="localData" />

      <div class="prompt-box-divider" />

      <PromptLimitQuality v-model="localData" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiButton } from '@leechanyong/ispark-ui'
import type { ChatPolicyLimitData } from '~/types/chat-policy'
import { useChatPolicyStore } from '~/composables/chat-policy/useChatPolicyStore'

const { limitData, handleSelectLimitData, handleSaveLimit } = useChatPolicyStore()

// 로컬 편집용 데이터
const localData = ref<ChatPolicyLimitData>({
  limitId: '',
  maxInTokens: 0,
  maxOutTokens: 0,
  ctxtWin: 0,
  dayUserLmt: 0,
  monOrgLmt: 0,
  rateLmtRpm: 0,
  minRespLen: 0,
  respTmo: 0,
  retryCnt: 0,
  streamYn: 'N',
  modifyDt: '',
})

// 초기 조회
onMounted(async () => {
  await handleSelectLimitData()
  localData.value = { ...limitData.value }
})

// 저장
const onSave = async () => {
  await handleSaveLimit(localData.value)
}

// 기본값 복원
const onReset = () => {
  localData.value = {
    ...localData.value,
    maxInTokens: 4000,
    maxOutTokens: 2000,
    ctxtWin: 8000,
    dayUserLmt: 100,
    monOrgLmt: 50000,
    rateLmtRpm: 20,
    minRespLen: 50,
    respTmo: 30,
    retryCnt: 3,
    streamYn: 'Y',
  }
}
</script>
-->
