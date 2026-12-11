<template>
  <button
    type="button"
    class="chat-home-agent-card"
    :class="{ 'is-active': isActive }"
    :aria-pressed="isActive"
    :title="agent.description || agent.agentNm"
    @click="emit('select', agent)"
  >
    <!-- 아이콘 색은 목업처럼 분류(cncptTy)별 색 · 아이콘은 DB(ICON_CLASS_NM) 값이라 UiIcon 대신 아이콘 클래스 -->
    <span
      class="agent-dot"
      :class="`type-${(agent.cncptTy || '').toLowerCase()}`"
    >
      <i :class="[agent.iconClassNm || 'icon-search', 'size-20']" />
    </span>
    <span class="agent-copy">
      <strong class="agent-name">{{ agent.agentNm }}</strong>
      <small class="agent-desc">{{ agent.description || getChatIndexAgentSubLabel(agent) }}</small>
    </span>
  </button>
</template>

<script setup lang="ts">
import type { Agent } from '~/types/agent'
import { getChatIndexAgentSubLabel } from '~/composables/chat/useChatAgentRegistry'

interface Props {
  agent: Agent
  isActive?: boolean
}

withDefaults(defineProps<Props>(), {
  isActive: false,
})

const emit = defineEmits<{
  select: [agent: Agent]
}>()
</script>
