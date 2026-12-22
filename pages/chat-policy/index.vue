<template>
  <div class="chat-policy-page">
    <div class="chat-policy-page-header">
      <UiTab
        v-model="activeTab"
        :tabs="tabs"
      />
    </div>

    <div class="chat-policy-page-body wide-center">
      <div class="com-list-header">
        <div class="com-list-header-left">
          <h2 class="com-list-title">챗봇 사용 정책</h2>
          <p class="com-list-desc">챗봇 사용에 대한 사용 기준과 금지어·필터링 정책을 관리합니다.</p>
        </div>
      </div>

      <!-- 탭별 본문: key로 교체 시 AOS가 새 요소로 인식해 fade-up 재생 -->
      <div
        :key="activeTab"
        class="chat-policy-tab-panel"
        data-aos="fade-up"
      >
        <!-- 사용 기준 -->
        <ChatPolicyLimit v-if="activeTab === 'limit'" />

        <!-- 금지어/필터링 -->
        <ChatPolicyFilter v-else-if="activeTab === 'filter'" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiTab } from '@leechanyong/ispark-ui'
import AOS from 'aos'

const activeTab = ref('limit')

const { handleSelectFilterData, handleSelectLimitData } = useChatPolicyStore()

const refreshPanelAos = () => {
  nextTick(() => {
    AOS.refresh()
  })
}

// 금지어 탭은 마운트 시 빈 목록 → API 후 태그/정책이 생기며 높이가 튀므로, 페이지 진입 시 미리 조회해 둠
onMounted(() => {
  handleSelectFilterData()
  handleSelectLimitData()
  refreshPanelAos()
})

watch(activeTab, () => {
  refreshPanelAos()
})

const tabs = [
  { label: '사용 기준', value: 'limit' },
  { label: '금지어/필터링', value: 'filter' },
]
</script>
