<template>
  <div class="chunk-profile-panel">
    <div class="chunk-profile-panel-head">
      <p class="chunk-profile-section-title">
        판정 규칙 및 청킹 설정
        <span
          v-if="canEdit"
          class="chunk-profile-desc"
          >드래그로 판정 순서 변경</span
        >
      </p>
    </div>

    <table class="chunk-profile-table">
      <colgroup>
        <col style="width: 36px" />
        <col style="width: 56px" />
        <col style="width: 160px" />
        <col />
        <col style="width: 110px" />
        <col style="width: 84px" />
        <col style="width: 84px" />
        <col style="width: 72px" />
        <col style="width: 90px" />
        <col style="width: 64px" />
        <col style="width: 80px" />
      </colgroup>
      <thead>
        <tr>
          <th />
          <th>순서</th>
          <th>프로파일</th>
          <th>판정 규칙</th>
          <th>청킹</th>
          <th>최대 크기</th>
          <th>최소 크기</th>
          <th>오버랩</th>
          <th>문서</th>
          <th>사용</th>
          <th />
        </tr>
      </thead>

      <!-- 판정 순서를 바꿀 수 있는 프로파일 -->
      <draggable
        v-model="profiles"
        tag="tbody"
        item-key="profId"
        handle=".chunk-profile-drag"
        animation="200"
        :disabled="!canEdit"
        @end="emit('order-end')"
      >
        <template #item="{ element, index }">
          <ChunkProfileTableRow
            :profile="element"
            :order="index + 1"
            :can-edit="canEdit"
            :is-reindex-needed="isReindexNeeded(element)"
            @toggle-use="(useYn) => emit('toggle-use', element, useYn)"
            @edit="emit('edit', element)"
          />
        </template>
      </draggable>

      <!-- 기본 프로파일 — 항상 마지막, 드래그·끄기 불가 -->
      <tbody v-if="defaultProfile">
        <ChunkProfileTableRow
          :profile="defaultProfile"
          :order="0"
          :can-edit="canEdit"
          :is-reindex-needed="isReindexNeeded(defaultProfile)"
          @edit="emit('edit', defaultProfile)"
        />
      </tbody>
    </table>

    <UiEmpty
      v-if="!profiles.length && !defaultProfile"
      title="등록된 청킹 프로파일이 없습니다."
    />

    <div class="chunk-profile-notice">
      <UiIcon
        name="info"
        size="14"
      />
      <span>
        <strong>위에서부터 차례로 검사해 처음 맞는 유형</strong>으로 정합니다. 예) 표도 많고 조항도 많은 문서 → 위쪽에
        있는 프로파일. 기본 프로파일은 항상 마지막이며 끌 수 없습니다.
      </span>
    </div>

    <div
      v-if="reindexNeededProfiles.length"
      class="chunk-profile-panel-foot"
    >
      <span class="chunk-profile-changed">
        {{ reindexNeededProfiles.map((p) => `${p.profCd} ${p.profNm}`).join(', ') }} 크기 변경 · 재색인 필요
      </span>
      <UiButton
        variant="outline"
        size="sm"
        @click="emit('reindex')"
      >
        재색인 대상 확인
      </UiButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import draggable from 'vuedraggable'
import { UiButton, UiEmpty, UiIcon } from '@leechanyong/ispark-ui'
import ChunkProfileTableRow from '~/components/chunk-profile/ChunkProfileTableRow.vue'
import type { ChunkProfile } from '~/types/chunk-profile'

const props = defineProps<{
  defaultProfile: ChunkProfile | null
  reindexNeededProfiles: ChunkProfile[]
  canEdit: boolean
}>()

/** 드래그 대상 (기본 프로파일 제외) */
const profiles = defineModel<ChunkProfile[]>('orderedProfiles', { required: true })

const emit = defineEmits<{
  'order-end': []
  'toggle-use': [profile: ChunkProfile, useYn: 'Y' | 'N']
  edit: [profile: ChunkProfile]
  reindex: []
}>()

const isReindexNeeded = (profile: ChunkProfile) => props.reindexNeededProfiles.some((p) => p.profId === profile.profId)
</script>
