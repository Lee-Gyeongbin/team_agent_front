<template>
  <div class="chat-home-agent-panel">
    <div class="chat-home-agent-panel-head">
      <div
        class="chat-home-pill-grp"
        role="tablist"
        aria-label="에이전트 분류"
      >
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          role="tab"
          class="chat-home-pill"
          :class="{ 'is-active': currentTabKey === tab.key }"
          :aria-selected="currentTabKey === tab.key"
          @click="activeTabKey = tab.key"
        >
          {{ tab.label }}
          <span class="count">{{ tab.count }}</span>
        </button>
      </div>
      <button
        type="button"
        class="chat-home-link-btn"
        @click="emit('open-all')"
      >
        전체 보기
        <UiIcon
          name="chevron-right"
          size="14"
        />
      </button>
    </div>

    <p class="chat-home-agent-panel-desc">{{ currentTagline }}</p>

    <!-- 로딩 -->
    <div
      v-if="isLoading"
      class="chat-home-agent-grid"
    >
      <span
        v-for="n in 6"
        :key="n"
        class="chat-home-agent-card is-skeleton"
      />
    </div>

    <!-- 빈 상태 -->
    <UiEmpty
      v-else-if="currentAgents.length === 0"
      title="사용 가능한 에이전트가 없습니다."
      description="에이전트 관리에서 등록해 주세요."
    />

    <!-- 에이전트 카드 -->
    <div
      v-else
      class="chat-home-agent-grid"
    >
      <ChatHomeAgentCard
        v-for="agent in currentAgents"
        :key="agent.agentId"
        :agent="agent"
        :is-active="selectedAgentId === agent.agentId"
        @select="emit('select', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiIcon, UiEmpty } from '@leechanyong/ispark-ui'
import type { Agent } from '~/types/agent'
import { CHAT_THEMES, groupAgentsByTheme } from '~/utils/chat/chatThemeUtil'

interface Props {
  agents: Agent[]
  /** 최근 사용 순 에이전트 (없으면 '최근 사용' 탭 숨김) */
  recentAgents: Agent[]
  selectedAgentId: string | null
  isLoading: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  select: [agent: Agent]
  'open-all': []
}>()

const RECENT_TAB_KEY = 'recent'

interface PanelTab {
  key: string
  label: string
  tagline: string
  count: number
}

const groupedAgents = computed(() => groupAgentsByTheme(props.agents))

/** 탭 목록 — 최근 사용(있을 때만) + 에이전트가 있는 분류 */
const tabs = computed<PanelTab[]>(() => {
  const themeTabs = CHAT_THEMES.map((theme) => ({
    key: theme.key,
    label: theme.label,
    tagline: theme.tagline,
    count: groupedAgents.value[theme.key]?.length ?? 0,
  })).filter((tab) => props.isLoading || tab.count > 0)

  if (props.recentAgents.length === 0) return themeTabs
  return [
    {
      key: RECENT_TAB_KEY,
      label: '최근 사용',
      tagline: '최근에 쓴 에이전트예요 · 고르면 입력창에 바로 적용됩니다',
      count: props.recentAgents.length,
    },
    ...themeTabs,
  ]
})

/** 사용자가 고른 탭 (null = 첫 탭) */
const activeTabKey = ref<string | null>(null)

/** 고른 탭이 사라졌으면(최근 사용 0건 등) 첫 탭으로 대체 */
const currentTabKey = computed(() => {
  const keys = tabs.value.map((tab) => tab.key)
  if (activeTabKey.value && keys.includes(activeTabKey.value)) return activeTabKey.value
  return keys[0] ?? ''
})

const currentTagline = computed(() => tabs.value.find((tab) => tab.key === currentTabKey.value)?.tagline ?? '')

const currentAgents = computed(() => {
  if (currentTabKey.value === RECENT_TAB_KEY) return props.recentAgents
  return groupedAgents.value[currentTabKey.value] ?? []
})
</script>
