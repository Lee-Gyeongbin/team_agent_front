<template>
  <div class="prompt-page">
    <!-- 탭 바: 시스템 프롬프트만 남아 비활성 (금지어/필터링·토큰/응답 제한은 챗봇 사용 정책으로 이동)
    <div class="prompt-page-header">
      <UiTab
        v-model="activeTab"
        :tabs="tabs"
        align="left"
        content-max-width="800px"
      />
    </div>
    -->

    <div class="prompt-page-body">
      <div
        class="prompt-tab-panel"
        data-aos="fade-up"
      >
        <!-- 시스템 프롬프트 -->
        <PromptSystem />

        <!-- 금지어/필터링: 챗봇 사용 정책 > 금지어/필터링으로 이동
        <PromptFilter v-else-if="activeTab === 'filter'" />
        -->

        <!-- 토큰/응답 제한: 챗봇 사용 정책 > 사용 기준 / 모델 설정으로 이동 (PromptLimit* 파일은 주석 처리)
        <PromptLimit v-else-if="activeTab === 'limit'" />
        -->
        <!-- <PromptTemplate /> -->
        <!-- <PromptVersion /> -->
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AOS from 'aos'

// 탭 전환 시 사용하던 값: const activeTab = ref('system'), tabs = [시스템 프롬프트, 금지어/필터링, 토큰/응답 제한]
onMounted(() => {
  nextTick(() => {
    AOS.refresh()
  })
})
</script>
