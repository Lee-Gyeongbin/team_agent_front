<template>
  <div
    class="com-list-header"
    :class="{ 'is-scrolled': isScrolled }"
  >
    <div class="com-list-header-left">
      <h2 class="com-list-title">Agent 관리</h2>
      <p class="com-list-desc">
        챗봇에 노출되는 에이전트를 등록하고 순서·사용 여부를 관리합니다. ·
        <span class="count-active">사용 {{ activeCount }}</span> / 전체 {{ totalCount }}
      </p>
    </div>
    <UiButton
      variant="primary"
      @click="$emit('add')"
    >
      <template #icon-left>
        <UiIcon
          name="plus"
          size="16"
        />
      </template>
      Agent 추가
    </UiButton>
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiIcon } from '@leechanyong/ispark-ui'

const isScrolled = inject('isScrolled', ref(false))

interface Props {
  activeCount: number
  totalCount: number
}

defineProps<Props>()
defineEmits<{
  add: []
}>()
</script>
