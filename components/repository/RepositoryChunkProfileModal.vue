<template>
  <UiModal
    :is-open="isOpen"
    title="청킹 프로파일 배정"
    max-width="560px"
    @close="emit('close')"
  >
    <div class="repo-prof-assign">
      <UiLoading
        v-if="isLoading"
        text="불러오는 중..."
      />
      <UiEmpty
        v-else-if="!metric"
        title="문서 정보를 불러오지 못했습니다."
      />
      <template v-else>
        <p class="repo-prof-assign-file">{{ metric.fileName }}</p>

        <!-- 자동 판정 근거 -->
        <p class="repo-prof-assign-section-title">자동 판정 근거</p>
        <template v-if="metric.autoProfCd">
          <div class="repo-prof-metric-grp">
            <div
              v-for="item in metricItems"
              :key="item.ruleKey"
              class="repo-prof-metric"
              :class="{ 'is-hit': item.isHit }"
            >
              <span class="repo-prof-metric-label">{{ item.label }}</span>
              <b class="repo-prof-metric-value">{{ item.value }}</b>
              <span class="repo-prof-metric-rule">{{ item.profCd }} 기준 {{ item.ruleDesc }}</span>
            </div>
          </div>
          <p class="repo-prof-assign-desc">
            자동 판정: <b>{{ autoProfLabel }}</b>
            <template v-if="metric.pages"> · 표본 {{ metric.scannedPages || '-' }}/{{ metric.pages }}쪽</template>
            <template v-if="metric.profilerVer"> · 판정 규칙 {{ metric.profilerVer }}</template>
          </p>
        </template>
        <p
          v-else
          class="repo-prof-assign-desc"
        >
          아직 측정 기록이 없습니다. 업로드할 때 자동으로 판정되며, 미배정 문서는 구축할 때 기본 프로파일로 처리됩니다.
        </p>
        <p
          v-if="metric.measureErr"
          class="repo-prof-assign-desc is-warn"
        >
          측정하지 못함: {{ metric.measureErr }}
        </p>

        <!-- 배정할 프로파일 -->
        <p class="repo-prof-assign-section-title">배정할 프로파일</p>
        <div class="repo-prof-radio-grp">
          <label
            v-for="prof in selectableProfiles"
            :key="prof.profId"
            class="repo-prof-radio"
            :class="{ 'is-active': selectedProfId === prof.profId }"
          >
            <input
              v-model="selectedProfId"
              type="radio"
              name="repo-prof-assign"
              :value="prof.profId"
            />
            <ChunkProfileBadge :prof-cd="prof.profCd" />
            <span class="repo-prof-radio-name">{{ prof.profNm }}</span>
            <span class="repo-prof-radio-size">
              {{ prof.chunkSize }} / {{ prof.chunkMinSize }} / {{ prof.chunkOverlap }}
            </span>
          </label>
        </div>

        <!-- 사유 -->
        <p class="repo-prof-assign-section-title">사유 <span class="required">*</span></p>
        <UiTextarea
          ref="reasonRef"
          v-model="assignRsn"
          :max-length="ASSIGN_RSN_MAX"
          :rows="3"
          size="md"
          border
          show-counter
          placeholder="예) 조항형이지만 별표 서식이 대부분이라 표 집약형으로 처리"
        />

        <div class="repo-prof-assign-notice">
          저장하면 수동 배정으로 바뀌어 이후 자동 재판정에서 제외됩니다. 이 문서가 들어 있는 프로파일 방식 데이터셋은
          다시 구축해야 반영됩니다.
        </div>
      </template>
    </div>

    <template #footer>
      <UiButton
        v-if="metric?.profAssignTp === 'MANUAL'"
        variant="outline"
        size="lg"
        class="repo-prof-assign-reset"
        :disabled="isSaving"
        @click="doReset"
      >
        <template #icon-left>
          <UiIcon
            name="rotate-ccw"
            size="16"
          />
        </template>
        자동 판정으로 되돌리기
      </UiButton>
      <UiButton
        variant="secondary"
        size="lg"
        @click="emit('close')"
      >
        취소
      </UiButton>
      <UiButton
        variant="primary"
        size="lg"
        :disabled="!metric || isSaving"
        @click="onSave"
      >
        저장
      </UiButton>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { UiButton, UiEmpty, UiIcon, UiLoading, UiModal, UiTextarea } from '@leechanyong/ispark-ui'
import ChunkProfileBadge from '~/components/chunk-profile/ChunkProfileBadge.vue'
import { useChunkProfileApi } from '~/composables/chunk-profile/useChunkProfileApi'
import type {
  ChunkProfile,
  ChunkProfileAssignResult,
  ChunkProfileDocMetric,
  ChunkProfileResult,
} from '~/types/chunk-profile'
import { CHUNK_PROFILE_METRIC_LABELS } from '~/types/chunk-profile'

/**
 * 문서 청킹 프로파일 수동 배정 / 자동 판정으로 되돌리기.
 * 열 때마다 배정 근거(TB_DOC_STRUCT_METRIC)를 다시 조회한다.
 */
const props = defineProps<{
  isOpen: boolean
  docFileId: string
  /** 프로파일 목록 (판정 규칙·크기 표시용) */
  profileList: ChunkProfile[]
}>()

const emit = defineEmits<{
  close: []
  /** 배정이 바뀌었을 때 — 목록·칩 건수 새로고침 */
  saved: []
}>()

const ASSIGN_RSN_MAX = 500

/** 판정 지표 키 → 근거 필드 (RULE_KEY 와 1:1). 라벨·단위는 공용 CHUNK_PROFILE_METRIC_LABELS */
const METRIC_FIELD_KEYS: Record<string, keyof ChunkProfileDocMetric> = {
  table_area_pct: 'tableAreaPct',
  math_per_1kw: 'mathPer1kw',
  img_area_pct: 'imgAreaPct',
  shall_per_1kw: 'shallPer1kw',
}
const METRIC_FIELDS: Record<string, { label: string; field: keyof ChunkProfileDocMetric; unit: string }> =
  Object.fromEntries(
    Object.entries(METRIC_FIELD_KEYS).map(([key, field]) => [
      key,
      {
        field,
        label: CHUNK_PROFILE_METRIC_LABELS[key]?.label || key,
        unit: CHUNK_PROFILE_METRIC_LABELS[key]?.unit || '',
      },
    ]),
  )

const { fetchChunkProfileDocMetric, fetchAssignDocChunkProfile, fetchResetDocChunkProfile } = useChunkProfileApi()

const isLoading = ref(false)
const isSaving = ref(false)
const metric = ref<ChunkProfileDocMetric | null>(null)
const selectedProfId = ref('')
const assignRsn = ref('')
const reasonRef = ref<InstanceType<typeof UiTextarea> | null>(null)

/** 사용 중인 프로파일만 배정할 수 있다 */
const selectableProfiles = computed(() => props.profileList.filter((p) => p.useYn === 'Y'))

/** 판정 지표 4칸 — 규칙이 있는 프로파일 순서대로 */
const metricItems = computed(() => {
  const m = metric.value
  if (!m) return []
  return props.profileList
    .filter((p) => p.ruleKey && METRIC_FIELDS[p.ruleKey])
    .map((p) => {
      const def = METRIC_FIELDS[p.ruleKey]!
      const raw = m[def.field]
      const value = raw === '' || raw === null || raw === undefined ? '-' : `${raw}${def.unit}`
      return {
        ruleKey: p.ruleKey,
        label: def.label,
        value,
        profCd: p.profCd,
        ruleDesc: p.ruleDesc,
        isHit: m.ruleKey === p.ruleKey,
      }
    })
})

const autoProfLabel = computed(() => {
  const cd = metric.value?.autoProfCd
  if (!cd) return '-'
  const prof = props.profileList.find((p) => p.profCd === cd)
  return prof ? `${cd} ${prof.profNm}` : cd
})

const loadMetric = async () => {
  isLoading.value = true
  metric.value = null
  selectedProfId.value = ''
  assignRsn.value = ''
  try {
    const res = await fetchChunkProfileDocMetric(props.docFileId)
    if (res.result === 'FAIL' || !res.data) {
      openToast({ message: res.msg || '문서 정보를 불러오지 못했습니다.', type: 'warning' })
      return
    }
    metric.value = res.data
    // 현재 배정이 없으면(미배정) 기본 프로파일을 미리 선택
    const defaultProf = props.profileList.find((p) => p.defaultYn === 'Y')
    selectedProfId.value = res.data.chunkProfId || defaultProf?.profId || ''
    if (res.data.profAssignTp === 'MANUAL') assignRsn.value = res.data.profAssignRsn || ''
  } finally {
    isLoading.value = false
  }
}

/** 열 때마다 새로 마운트된다(RepositoryFilePage 에서 v-if) — 마운트 시 한 번 조회 */
if (props.docFileId) void loadMetric()

/** 저장·되돌리기 결과 처리 — 다시 구축할 데이터셋이 있으면 안내 */
const onAssignResult = (res: ChunkProfileResult<ChunkProfileAssignResult>, doneMessage: string) => {
  if (res.result === 'FAIL') {
    openToast({ message: res.msg || '저장하지 못했습니다.', type: 'warning' })
    return
  }
  const datasetCnt = res.data?.changed ? (res.data.datasetIdList?.length ?? 0) : 0
  openToast({
    message: datasetCnt > 0 ? `${doneMessage} 데이터셋 ${datasetCnt}개는 재구축해야 반영됩니다.` : doneMessage,
    type: 'success',
  })
  emit('saved')
  emit('close')
}

const onSave = async () => {
  if (!selectedProfId.value) {
    openToast({ message: '배정할 프로파일을 선택해주세요.', type: 'warning' })
    return
  }
  if (!assignRsn.value.trim()) {
    openToast({ message: '변경 사유를 입력해주세요.', type: 'warning' })
    reasonRef.value?.focus()
    return
  }
  isSaving.value = true
  try {
    const res = await fetchAssignDocChunkProfile(props.docFileId, selectedProfId.value, assignRsn.value.trim())
    onAssignResult(res, '프로파일을 배정했습니다.')
  } finally {
    isSaving.value = false
  }
}

const doReset = async () => {
  const confirmed = await openConfirm({
    title: '자동 판정으로 되돌리기',
    message: '수동 배정을 풀고 프로파일러 판정값으로 되돌립니다.\n측정 기록이 없으면 미배정이 됩니다.',
  })
  if (!confirmed) return
  isSaving.value = true
  try {
    const res = await fetchResetDocChunkProfile(props.docFileId)
    onAssignResult(res, '자동 판정으로 되돌렸습니다.')
  } finally {
    isSaving.value = false
  }
}
</script>
