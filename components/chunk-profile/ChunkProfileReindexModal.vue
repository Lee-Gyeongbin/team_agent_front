<template>
  <UiModal
    :is-open="isOpen"
    title="재색인 대상 확인"
    size="lg"
    @close="emit('close')"
  >
    <div
      v-if="impact"
      class="chunk-profile-reindex"
    >
      <p class="chunk-profile-reindex-lead">
        크기를 바꾼 프로파일 <strong>{{ profileNames }}</strong
        >에 배정된 문서 <strong>{{ impact.targetDocCnt }}건</strong>이 대상입니다. 수동 배정 문서도 포함합니다 — 수동
        배정은 자동 재판정에서만 빠지고 크기 변경은 똑같이 따라갑니다.
      </p>

      <table
        v-if="impact.datasetList.length"
        class="chunk-profile-table"
      >
        <thead>
          <tr>
            <th class="is-left">데이터셋</th>
            <th>대상 문서</th>
            <th>조치</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="ds in impact.datasetList"
            :key="ds.datasetId"
          >
            <td>{{ ds.dsNm }}</td>
            <td class="is-center">{{ ds.targetDocCnt }}</td>
            <td class="is-center">
              <UiBadge
                variant="warning"
                size="sm"
              >
                전체 재구축 필요
              </UiBadge>
            </td>
          </tr>
        </tbody>
      </table>
      <UiEmpty
        v-else
        title="다시 구축할 프로파일 방식 데이터셋이 없습니다."
      />

      <p class="chunk-profile-desc">
        전환 전 데이터셋은 자체 청킹 설정을 쓰므로 영향이 없습니다. 재구축은 문서데이터셋(RAG) 화면에서 실행하며,
        여기서는 요청을 기록하고 대상을 안내합니다.
      </p>
    </div>

    <template #footer>
      <div class="modal-dialog-footer">
        <UiButton
          class="btn-modal-dialog"
          variant="outline"
          size="lg"
          @click="emit('close')"
        >
          닫기
        </UiButton>
        <template v-if="canEdit">
          <UiButton
            class="btn-modal-dialog"
            variant="outline"
            size="lg"
            @click="emit('request', false)"
          >
            재색인 요청 기록
          </UiButton>
          <UiButton
            class="btn-modal-dialog"
            variant="primary"
            size="lg"
            @click="emit('request', true)"
          >
            기록 후 문서데이터셋으로
          </UiButton>
        </template>
      </div>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { UiBadge, UiButton, UiEmpty, UiModal } from '@leechanyong/ispark-ui'
import type { ChunkProfile, ChunkProfileReindexImpact } from '~/types/chunk-profile'

const props = defineProps<{
  isOpen: boolean
  impact: ChunkProfileReindexImpact | null
  profiles: ChunkProfile[]
  canEdit: boolean
}>()

const emit = defineEmits<{
  close: []
  /** goDataset = 기록 후 문서데이터셋 화면으로 이동 */
  request: [goDataset: boolean]
}>()

const profileNames = computed(() => props.profiles.map((p) => `${p.profCd} ${p.profNm}`).join(', '))
</script>
