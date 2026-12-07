<template>
  <tr
    class="chunk-profile-row"
    :class="{ 'is-default': isDefault, 'is-off': profile.useYn !== 'Y' }"
  >
    <td class="chunk-profile-drag-cell">
      <span
        v-if="!isDefault && canEdit"
        class="chunk-profile-drag"
      >
        <UiIcon
          name="grip-vertical"
          size="16"
        />
      </span>
    </td>
    <td class="is-center">
      <span v-if="isDefault">–</span>
      <span
        v-else
        class="chunk-profile-order"
        >{{ order }}</span
      >
    </td>
    <td>
      <div class="chunk-profile-name">
        <ChunkProfileBadge :prof-cd="profile.profCd" />
        <span>{{ profile.profNm }}</span>
      </div>
    </td>
    <td>
      <div class="chunk-profile-rule">
        <p class="chunk-profile-rule-title">
          {{ profile.description }}
          <UiBadge
            v-if="isDefault"
            variant="default"
            size="sm"
          >
            기본값
          </UiBadge>
        </p>
        <p class="chunk-profile-rule-desc">{{ profile.ruleDesc }}</p>
      </div>
    </td>
    <td class="is-center">
      <span
        class="chunk-profile-algo"
        :title="profile.chunkOptDesc"
        >{{ algoLabel }}</span
      >
    </td>
    <td class="is-num">{{ formatNum(profile.chunkSize) }}</td>
    <td class="is-num">{{ formatNum(profile.chunkMinSize) }}</td>
    <td class="is-num">{{ formatNum(profile.chunkOverlap) }}</td>
    <td class="is-center">
      <NuxtLink
        class="chunk-profile-doc-link"
        :to="{ path: '/repository', query: { chunkProfId: profile.profId } }"
      >
        {{ profile.docCnt || 0 }}<small>건</small>
      </NuxtLink>
      <div v-if="isReindexNeeded">
        <UiBadge
          variant="warning"
          size="sm"
        >
          재색인 필요
        </UiBadge>
      </div>
    </td>
    <td class="is-center">
      <UiToggle
        :model-value="profile.useYn === 'Y'"
        :disabled="isDefault || !canEdit"
        label="사용"
        label-hidden
        @update:model-value="(on: boolean) => emit('toggle-use', on ? 'Y' : 'N')"
      />
    </td>
    <td class="is-center">
      <UiButton
        variant="outline"
        size="xs"
        @click="emit('edit')"
      >
        {{ canEdit ? '편집' : '보기' }}
      </UiButton>
    </td>
  </tr>
</template>

<script setup lang="ts">
import { UiBadge, UiButton, UiIcon, UiToggle } from '@leechanyong/ispark-ui'
import ChunkProfileBadge from '~/components/chunk-profile/ChunkProfileBadge.vue'
import type { ChunkProfile } from '~/types/chunk-profile'

const props = defineProps<{
  profile: ChunkProfile
  /** 판정 순서 (기본 프로파일은 0) */
  order: number
  canEdit: boolean
  isReindexNeeded: boolean
}>()

const emit = defineEmits<{
  'toggle-use': [useYn: 'Y' | 'N']
  edit: []
}>()

const isDefault = computed(() => props.profile.defaultYn === 'Y')

/** 공통코드명 'MARKDOWN(헤딩 기반)' 등에서 앞 단어만 칩으로 */
const algoLabel = computed(() => (props.profile.chunkAlgoNm || props.profile.chunkAlgoCd).split(/[\s(]/)[0])

const formatNum = (value: number | string) => (value === '' || value === null ? '-' : Number(value).toLocaleString())
</script>
