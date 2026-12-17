<template>
  <aside
    class="com-filter-panel"
    aria-label="목록 필터"
  >
    <div
      v-for="group in groups"
      :key="group.key"
      class="com-filter-grp"
    >
      <p class="com-filter-title">{{ group.label }}</p>
      <button
        v-for="item in [{ value: '', label: '전체', count: totalCount }, ...group.items]"
        :key="`${group.key}-${item.value}`"
        type="button"
        class="com-filter-item"
        :class="{ 'is-active': (modelValue[group.key] ?? '') === item.value }"
        :aria-pressed="(modelValue[group.key] ?? '') === item.value"
        @click="onSelect(group.key, item.value)"
      >
        <span class="com-filter-label">{{ item.label }}</span>
        <span class="com-filter-count">{{ item.count }}</span>
      </button>
    </div>

    <p
      v-if="hint"
      class="com-filter-hint"
    >
      {{ hint }}
    </p>
  </aside>
</template>

<script setup lang="ts">
/**
 * 목록 화면 좌측 필터 패널 (모델설정 · Agent 관리 공용)
 * - 그룹별로 값 하나를 고른다. 빈 문자열('') = 전체
 * - 스타일: assets/styles/components/_com-card-list.scss
 */
export interface ComFilterItem {
  value: string
  label: string
  count: number
}

export interface ComFilterGroup {
  key: string
  label: string
  items: ComFilterItem[]
}

interface Props {
  modelValue: Record<string, string>
  groups: ComFilterGroup[]
  totalCount: number
  hint?: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: Record<string, string>]
}>()

const onSelect = (key: string, value: string) => {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}
</script>
