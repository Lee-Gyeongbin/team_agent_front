<template>
  <div class="chat-policy-limit">
    <div class="prompt-box">
      <!-- 헤더 -->
      <div class="prompt-box-header">
        <div class="prompt-box-title">
          <span class="prompt-box-name">사용 한도 설정</span>
          <span class="prompt-box-sub"
            >사용자·조직 단위 한도를 설정합니다. 0으로 설정 시 무제한으로 적용되며, 모델별 한도는 모델 설정에서
            지정합니다.</span
          >
        </div>
      </div>

      <div class="chat-policy-limit-section">
        <div class="chat-policy-limit-fields-wide">
          <!-- 조직 전체 월간 한도 -->
          <div class="chat-policy-limit-field">
            <label class="chat-policy-limit-label">조직 전체 월간 한도</label>
            <UiInput
              v-model="localData.monOrgLmt"
              number-only
              size="sm"
              desc="이번 달 전체 토큰 합계 기준"
            />
          </div>

          <!-- 사용자당 일일 요청 한도 -->
          <div class="chat-policy-limit-field">
            <label class="chat-policy-limit-label">사용자당 일일 요청 한도</label>
            <UiInput
              v-model="localData.dayUserLmt"
              number-only
              size="sm"
              desc="1인당 하루 질문 횟수 기준"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiInput } from '@leechanyong/ispark-ui'
import type { ChatPolicyLimitData } from '~/types/chat-policy'

const localData = defineModel<ChatPolicyLimitData>({ required: true })
</script>
