<template>
  <UiModal
    :is-open="isOpen"
    title="미배정 문서 판정"
    size="lg"
    @close="onClose"
  >
    <div class="chunk-profile-reindex">
      <p class="chunk-profile-reindex-lead">
        프로파일이 아직 정해지지 않은 문서를 측정해 배정합니다. 수동 배정 문서는 바꾸지 않습니다. 문서당 1~3초 걸리고,
        한 번에 최대 {{ CHUNK_PROFILE_JUDGE_BATCH_MAX }}건까지 처리합니다. (새로 올리는 문서는 업로드할 때 자동으로
        판정됩니다)
      </p>

      <UiLoading
        v-if="docs === null"
        text="미배정 문서를 불러오는 중..."
      />

      <UiEmpty
        v-else-if="!docs.length"
        title="판정할 미배정 문서가 없습니다."
      />

      <table
        v-else
        class="chunk-profile-table"
      >
        <thead>
          <tr>
            <th class="is-left">문서</th>
            <th class="chunk-profile-judge-type">형식</th>
            <th class="is-left">결과</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="doc in docs"
            :key="doc.docFileId"
          >
            <td class="chunk-profile-judge-name">{{ doc.fileName }}</td>
            <td class="is-center">{{ fileExt(doc.fileName) }}</td>
            <td>
              <span
                v-if="doc.profCd"
                class="chunk-profile-name"
              >
                <ChunkProfileBadge
                  :prof-cd="doc.profCd"
                  :title="doc.profNm"
                  size="sm"
                />
                {{ resultText(doc) }}
              </span>
              <span
                v-else
                class="chunk-profile-desc"
              >
                {{ hasJudged ? '판정 안 됨 (파일을 찾지 못함)' : '-' }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <p
        v-if="hasJudged && remainCnt > 0"
        class="chunk-profile-changed"
      >
        아직 미배정 문서 {{ remainCnt }}건이 남았습니다. 판정 실행을 다시 누르세요.
      </p>
    </div>

    <template #footer>
      <div class="modal-dialog-footer">
        <UiButton
          class="btn-modal-dialog"
          variant="outline"
          size="lg"
          :disabled="isJudging"
          @click="onClose"
        >
          닫기
        </UiButton>
        <UiButton
          class="btn-modal-dialog"
          variant="primary"
          size="lg"
          :disabled="!canRun"
          @click="emit('run')"
        >
          {{ isJudging ? '판정 중...' : '판정 실행' }}
        </UiButton>
      </div>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { UiButton, UiEmpty, UiLoading, UiModal } from '@leechanyong/ispark-ui'
import ChunkProfileBadge from '~/components/chunk-profile/ChunkProfileBadge.vue'
import type { ChunkProfileDocJudge } from '~/types/chunk-profile'
import { CHUNK_PROFILE_JUDGE_BATCH_MAX, CHUNK_PROFILE_METRIC_LABELS } from '~/types/chunk-profile'

const props = defineProps<{
  isOpen: boolean
  /** null = 조회 중 */
  docs: ChunkProfileDocJudge[] | null
  isJudging: boolean
  hasJudged: boolean
  remainCnt: number
}>()

const emit = defineEmits<{
  close: []
  run: []
}>()

/** 처음엔 대상이 있으면, 실행 후엔 남은 문서가 있으면 다시 실행할 수 있다 */
const canRun = computed(() => {
  if (props.isJudging || !props.docs?.length) return false
  return !props.hasJudged || props.remainCnt > 0
})

const fileExt = (fileName: string) => {
  const idx = fileName.lastIndexOf('.')
  return idx > -1 ? fileName.slice(idx + 1).toUpperCase() : '-'
}

/** 결과 문구 — 판정 지표 값 / 미지원 형식 / 규칙 해당 없음 */
const resultText = (doc: ChunkProfileDocJudge) => {
  const metric = CHUNK_PROFILE_METRIC_LABELS[doc.ruleKey]
  if (metric && doc.ruleValue !== '') return `${metric.label} ${doc.ruleValue}${metric.unit}`
  if (doc.measuredYn === 'N') return doc.measureErr.startsWith('지원하지 않는') ? '미지원 형식' : '측정 실패'
  return '규칙 해당 없음'
}

const onClose = () => {
  if (props.isJudging) return
  emit('close')
}
</script>
