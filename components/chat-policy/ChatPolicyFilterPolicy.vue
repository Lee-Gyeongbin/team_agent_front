<template>
  <div class="chat-policy-filter-policy">
    <div class="chat-policy-filter-policy-title">컨텐츠 필터링 정책</div>
    <div class="chat-policy-filter-policy-list">
      <div
        v-for="policy in policies"
        :key="policy.filterCd"
        class="chat-policy-filter-policy-item"
      >
        <UiCheckbox
          :model-value="policy.applyYn === 'Y'"
          @update:model-value="onToggle(policy.filterCd, $event)"
        >
          <span class="chat-policy-filter-policy-text"> {{ policy.filterName }} ({{ policy.filterDesc }}) </span>
        </UiCheckbox>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiCheckbox } from '@leechanyong/ispark-ui'
import type { ChatPolicyContentPolicy } from '~/types/chat-policy'

interface Props {
  policies: ChatPolicyContentPolicy[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:policies': [policies: ChatPolicyContentPolicy[]]
}>()

const onToggle = (filterCd: string, checked: boolean) => {
  const updated = props.policies.map((p) =>
    p.filterCd === filterCd ? { ...p, applyYn: checked ? ('Y' as const) : ('N' as const) } : p,
  )
  emit('update:policies', updated)
}
</script>
