<template>
  <UiModal
    :is-open="isOpen"
    title="에이전트"
    description="업무에 맞는 에이전트를 고르면 입력창에 바로 적용됩니다."
    max-width="820px"
    custom-class="chat-agent-picker-modal"
    @close="emit('close')"
  >
    <div class="chat-agent-picker">
      <div class="chat-agent-picker-tools">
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
            :class="{ 'is-active': activeTabKey === tab.key }"
            :aria-selected="activeTabKey === tab.key"
            @click="activeTabKey = tab.key"
          >
            {{ tab.label }}
            <span class="count">{{ tab.count }}</span>
          </button>
        </div>
        <UiInput
          v-model="keyword"
          class="chat-agent-picker-search"
          type="search"
          label="에이전트 검색"
          label-hidden
          placeholder="에이전트 검색"
        />
      </div>

      <div class="chat-agent-picker-body">
        <UiEmpty
          v-if="sections.length === 0"
          title="검색 결과가 없습니다."
        />
        <section
          v-for="section in sections"
          v-else
          :key="section.key"
          class="chat-agent-picker-section"
        >
          <h3 class="chat-agent-picker-section-title">
            {{ section.label }}
            <span class="count">{{ section.agents.length }}</span>
            <span class="desc">{{ section.tagline }}</span>
          </h3>
          <div class="chat-home-agent-grid">
            <ChatHomeAgentCard
              v-for="agent in section.agents"
              :key="agent.agentId"
              :agent="agent"
              :is-active="selectedAgentId === agent.agentId"
              @select="emit('select', $event)"
            />
          </div>
        </section>
      </div>
    </div>
  </UiModal>
</template>

<script setup lang="ts">
import { UiModal, UiInput, UiEmpty } from '@leechanyong/ispark-ui'
import type { Agent } from '~/types/agent'
import { CHAT_THEMES, groupAgentsByTheme } from '~/utils/chat/chatThemeUtil'

interface Props {
  isOpen: boolean
  agents: Agent[]
  selectedAgentId: string | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
  select: [agent: Agent]
}>()

const ALL_TAB_KEY = 'all'

const keyword = ref('')
const activeTabKey = ref(ALL_TAB_KEY)

/** 검색어(이름·설명)로 거른 에이전트 */
const filteredAgents = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return props.agents
  return props.agents.filter((agent) => `${agent.agentNm} ${agent.description ?? ''}`.toLowerCase().includes(q))
})

const groupedAgents = computed(() => groupAgentsByTheme(filteredAgents.value))

const tabs = computed(() => [
  {
    key: ALL_TAB_KEY,
    label: '전체',
    count: CHAT_THEMES.reduce((sum, theme) => sum + (groupedAgents.value[theme.key]?.length ?? 0), 0),
  },
  ...CHAT_THEMES.map((theme) => ({
    key: theme.key,
    label: theme.label,
    count: groupedAgents.value[theme.key]?.length ?? 0,
  })),
])

/** 화면에 그릴 분류 섹션 — 선택 탭 기준, 0건 분류는 제외 */
const sections = computed(() =>
  CHAT_THEMES.filter((theme) => activeTabKey.value === ALL_TAB_KEY || activeTabKey.value === theme.key)
    .map((theme) => ({ ...theme, agents: groupedAgents.value[theme.key] ?? [] }))
    .filter((section) => section.agents.length > 0),
)
</script>
