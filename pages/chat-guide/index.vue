<template>
  <div
    class="chat-guide-page"
    :class="{ 'is-fixed-height': activeTab !== 'greeting' }"
  >
    <div class="chat-guide-page-header">
      <UiTab
        v-model="activeTab"
        :tabs="tabs"
      />
    </div>

    <div class="chat-guide-page-body s-center">
      <div class="com-list-header">
        <div class="com-list-header-left">
          <h2 class="com-list-title">챗봇가이드</h2>
          <p class="com-list-desc">챗봇 인사멘트, 오류메시지, 점검·장애 공지를 관리합니다.</p>
        </div>
      </div>

      <!-- 인사멘트 -->
      <ChatGuideGreeting v-if="activeTab === 'greeting'" />

      <!-- 안내멘트: 컨펌 전까지 비활성
      <ChatGuideNotice v-else-if="activeTab === 'notice'" />
      -->

      <!-- 오류메시지 -->
      <ChatGuideError v-else-if="activeTab === 'error'" />

      <!-- 점검/장애 -->
      <ChatGuideMaintenance v-else-if="activeTab === 'maintenance'" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiTab } from '@leechanyong/ispark-ui'
import ChatGuideGreeting from '~/components/chat-guide/ChatGuideGreeting.vue'
// 안내멘트: 컨펌 전까지 비활성
// import ChatGuideNotice from '~/components/chat-guide/ChatGuideNotice.vue'
import ChatGuideError from '~/components/chat-guide/ChatGuideError.vue'
import ChatGuideMaintenance from '~/components/chat-guide/ChatGuideMaintenance.vue'

const activeTab = ref('greeting')

const tabs = [
  { label: '인사멘트', value: 'greeting' },
  // 안내멘트: 컨펌 전까지 비활성
  // { label: '안내멘트', value: 'notice' },
  { label: '오류메시지', value: 'error' },
  { label: '점검/장애', value: 'maintenance' },
]
</script>
