<template>
  <UiModal
    :is-open="isOpen"
    :title="profile ? `${profile.profCd} · ${profile.profNm}` : ''"
    size="md"
    @close="emit('close')"
  >
    <div
      v-if="profile"
      class="chunk-profile-edit"
    >
      <!-- 판정 규칙 (고정) -->
      <p class="chunk-profile-section-title">판정 규칙</p>
      <div class="chunk-profile-lock-field">
        <span>{{ profile.ruleDesc || '-' }}</span>
        <em>
          <UiIcon
            name="lock"
            size="12"
          />
          고정
        </em>
      </div>
      <p class="chunk-profile-desc">
        판정 규칙은 프로파일러가 측정하는 지표와 맞물려 있어 이 화면에서 바꾸지 않습니다. 변경이 필요하면 개발팀에
        요청하세요.
      </p>

      <!-- 청킹 방식 (고정) -->
      <p class="chunk-profile-section-title">청킹 방식</p>
      <div class="chunk-profile-lock-field">
        <span>
          <span class="chunk-profile-algo">{{ algoLabel }}</span>
          {{ profile.chunkOptDesc || '' }}
        </span>
        <em>
          <UiIcon
            name="lock"
            size="12"
          />
          고정
        </em>
      </div>

      <!-- 임베딩 안내 -->
      <p class="chunk-profile-section-title">임베딩</p>
      <div class="chunk-profile-info-box">
        임베딩 모델과 벡터DB는 <strong>데이터셋마다 선택</strong>합니다(문서데이터셋 생성 화면). 프로파일은 청크 크기만
        정합니다.
      </div>

      <!-- 청크 크기 (조정 가능) -->
      <p class="chunk-profile-section-title is-primary">청크 크기{{ canEdit ? ' — 조정 가능' : '' }}</p>
      <div
        v-for="field in sizeFields"
        :key="field.key"
        class="chunk-profile-slider-row"
      >
        <label class="chunk-profile-label">{{ field.label }}</label>
        <input
          v-model.number="form[field.key]"
          type="range"
          class="chunk-profile-range"
          :min="CHUNK_PROFILE_SIZE_LIMITS[field.key].min"
          :max="CHUNK_PROFILE_SIZE_LIMITS[field.key].max"
          :disabled="!canEdit"
        />
        <UiInput
          :model-value="form[field.key]"
          number-only
          size="sm"
          :disabled="!canEdit"
          @update:model-value="(v: string | number) => (form[field.key] = Number(v) || 0)"
        />
        <span class="chunk-profile-unit">토큰</span>
        <p class="chunk-profile-desc chunk-profile-slider-desc">{{ field.desc }}</p>
      </div>
      <p
        v-if="errorMessage"
        class="chunk-profile-error"
      >
        {{ errorMessage }}
      </p>

      <!-- 권장값 근거 -->
      <div class="chunk-profile-basis">
        <strong>권장값 근거</strong>
        <span>{{ profile.recBasisDesc || '-' }}</span>
        <small>실제 청크 수와 분포는 재구축이 끝난 뒤 문서데이터셋 화면에서 확인할 수 있습니다.</small>
      </div>

      <div
        v-if="canEdit && isSizeChanged"
        class="chunk-profile-warn-box"
      >
        크기를 저장하면 이 프로파일 문서 <strong>{{ profile.docCnt || 0 }}건</strong>이 든 프로파일 방식 데이터셋이
        재구축 대상이 됩니다.
      </div>
    </div>

    <template #footer>
      <div class="modal-dialog-footer chunk-profile-modal-footer">
        <UiButton
          v-if="canEdit"
          class="chunk-profile-footer-left"
          variant="ghost"
          size="lg"
          @click="applyRecommended"
        >
          권장값으로
        </UiButton>
        <UiButton
          class="btn-modal-dialog"
          variant="outline"
          size="lg"
          @click="emit('close')"
        >
          {{ canEdit ? '취소' : '닫기' }}
        </UiButton>
        <UiButton
          v-if="canEdit"
          class="btn-modal-dialog"
          variant="primary"
          size="lg"
          :disabled="!!errorMessage || !isSizeChanged"
          @click="onSave"
        >
          저장
        </UiButton>
      </div>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { UiButton, UiIcon, UiInput, UiModal } from '@leechanyong/ispark-ui'
import type { ChunkProfile, ChunkProfileSavePayload } from '~/types/chunk-profile'
import { CHUNK_PROFILE_SIZE_LIMITS } from '~/types/chunk-profile'

type SizeKey = keyof typeof CHUNK_PROFILE_SIZE_LIMITS

const props = defineProps<{
  isOpen: boolean
  profile: ChunkProfile | null
  canEdit: boolean
}>()

const emit = defineEmits<{
  close: []
  save: [payload: ChunkProfileSavePayload]
}>()

/** 열 때마다 새로 마운트된다(페이지에서 v-if) — 현재 값으로 시작 */
const form = reactive<Record<SizeKey, number>>({
  chunkSize: Number(props.profile?.chunkSize) || 0,
  chunkMinSize: Number(props.profile?.chunkMinSize) || 0,
  chunkOverlap: Number(props.profile?.chunkOverlap) || 0,
})

const fmt = (n: number | string) => Number(n || 0).toLocaleString()

const sizeFields = computed<{ key: SizeKey; label: string; desc: string }[]>(() => {
  const p = props.profile
  const lim = CHUNK_PROFILE_SIZE_LIMITS
  return [
    {
      key: 'chunkSize',
      label: '최대 크기',
      desc: `권장 ${fmt(p?.recChunkSize || 0)} · 허용 ${fmt(lim.chunkSize.min)} ~ ${fmt(lim.chunkSize.max)}. 이 크기를 넘는 절은 다시 나눕니다.`,
    },
    {
      key: 'chunkMinSize',
      label: '최소 크기',
      desc: `권장 ${fmt(p?.recChunkMinSize || 0)} · 이보다 작은 절은 다음 절과 합칩니다.`,
    },
    {
      key: 'chunkOverlap',
      label: '오버랩',
      desc: `권장 ${fmt(p?.recChunkOverlap || 0)} · 다시 나눈 조각 사이에만 적용됩니다.`,
    },
  ]
})

const algoLabel = computed(() => {
  const p = props.profile
  return p ? (p.chunkAlgoNm || p.chunkAlgoCd).split(/[\s(]/)[0] : ''
})

/** 백엔드 ChunkProfileServiceImpl.saveChunkProfile 과 같은 검사 */
const errorMessage = computed(() => {
  const lim = CHUNK_PROFILE_SIZE_LIMITS
  const labels: Record<SizeKey, string> = { chunkSize: '최대 크기', chunkMinSize: '최소 크기', chunkOverlap: '오버랩' }
  for (const key of Object.keys(lim) as SizeKey[]) {
    if (form[key] < lim[key].min || form[key] > lim[key].max) {
      return `${labels[key]}는 ${fmt(lim[key].min)} ~ ${fmt(lim[key].max)} 사이여야 합니다.`
    }
  }
  if (form.chunkMinSize >= form.chunkSize) return '최소 크기는 최대 크기보다 작아야 합니다.'
  if (form.chunkOverlap >= form.chunkSize) return '오버랩은 최대 크기보다 작아야 합니다.'
  return ''
})

const isSizeChanged = computed(() => {
  const p = props.profile
  if (!p) return false
  return (
    form.chunkSize !== Number(p.chunkSize) ||
    form.chunkMinSize !== Number(p.chunkMinSize) ||
    form.chunkOverlap !== Number(p.chunkOverlap)
  )
})

const applyRecommended = () => {
  const p = props.profile
  if (!p) return
  form.chunkSize = Number(p.recChunkSize) || 0
  form.chunkMinSize = Number(p.recChunkMinSize) || 0
  form.chunkOverlap = Number(p.recChunkOverlap) || 0
}

const onSave = () => {
  if (!props.profile || errorMessage.value) return
  emit('save', {
    profId: props.profile.profId,
    chunkSize: form.chunkSize,
    chunkMinSize: form.chunkMinSize,
    chunkOverlap: form.chunkOverlap,
  })
}
</script>
