<template>
  <div class="chat-policy-filter">
    <div class="prompt-box">
      <!-- 헤더 -->
      <div class="prompt-box-header">
        <div class="prompt-box-title">
          <span class="prompt-box-name">금지어 및 필터링 설정</span>
          <span class="prompt-box-sub">챗봇이 사용하지 말아야 할 단어나 민감한 키워드를 관리합니다.</span>
        </div>
      </div>

      <div class="chat-policy-filter-body">
        <div class="chat-policy-filter-columns">
          <!-- 입력 금지어 -->
          <ChatPolicyFilterKeyword
            title="입력 금지어"
            :keywords="localData.inputBanWords"
            word-type="I"
            placeholder="사용자가 입력 할 수 없는 단어 (욕설, 비속어) 입력"
            @update:keywords="localData.inputBanWords = $event"
          />

          <!-- 출력 금지어 -->
          <ChatPolicyFilterKeyword
            title="출력 금지어"
            :keywords="localData.outputBanWords"
            word-type="O"
            placeholder="챗봇이 응답에 포함 할 수 없는 단어"
            @update:keywords="localData.outputBanWords = $event"
          />
        </div>

        <!-- 구분선 -->
        <div class="chat-policy-filter-divider" />

        <!-- 컨텐츠 필터링 정책 -->
        <ChatPolicyFilterPolicy
          :policies="localData.policies"
          @update:policies="localData.policies = $event"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ChatPolicyFilterData } from '~/types/chat-policy'

const localData = defineModel<ChatPolicyFilterData>({ required: true })
</script>
