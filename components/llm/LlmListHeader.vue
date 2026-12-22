<template>
  <div
    class="com-list-header"
    :class="{ 'is-scrolled': isScrolled }"
  >
    <div class="com-list-header-left">
      <h2 class="com-list-title">모델설정</h2>
      <p class="com-list-desc">
        챗봇·에이전트가 쓰는 LLM을 등록하고 노출 순서·비용·사용 여부·사용 대상을 관리합니다. ·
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
      모델 추가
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
