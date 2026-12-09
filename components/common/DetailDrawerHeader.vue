<template>
  <!-- UiDrawer #header 슬롯용 — 제목 + 이전글·다음글 (오른쪽 전체화면·너비·닫기 버튼은 드로어가 그대로 그린다) -->
  <h3 class="ui-drawer-title">{{ title }}</h3>
  <div
    v-if="showNav"
    class="detail-drawer-nav"
  >
    <UiButton
      variant="outline"
      size="sm"
      :disabled="!hasPrev"
      @click="$emit('move', -1)"
    >
      <template #icon-left>
        <UiIcon
          name="chevron-left"
          size="14"
        />
      </template>
      이전글
    </UiButton>
    <UiButton
      variant="outline"
      size="sm"
      :disabled="!hasNext"
      @click="$emit('move', 1)"
    >
      다음글
      <template #icon-right>
        <UiIcon
          name="chevron-right"
          size="14"
        />
      </template>
    </UiButton>
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiIcon } from '@leechanyong/ispark-ui'

interface Props {
  title: string
  /** 목록에서 위(이전글)·아래(다음글) 글이 있는지 */
  hasPrev: boolean
  hasNext: boolean
  showNav?: boolean
}

withDefaults(defineProps<Props>(), { showNav: true })

defineEmits<{
  move: [step: -1 | 1]
}>()
</script>

<style lang="scss" scoped>
// 드로어 제목 — 본문의 글 제목(20px)보다 크게
.ui-drawer-title {
  font-size: 1.375rem; // 22px
  font-weight: $font-weight-bold;
}

// 오른쪽 드로어 버튼들 앞에 두고 세로 구분선으로 나눈다
.detail-drawer-nav {
  display: flex;
  align-items: center;
  gap: $spacing-sm;
  margin-inline-start: auto;
  padding-inline-end: $spacing-md;
  border-inline-end: 1px solid $color-border;
}
</style>
