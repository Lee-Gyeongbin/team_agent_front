<template>
  <UiModal
    :is-open="isOpen"
    title="새 RAG 데이터셋 생성"
    max-width="720px"
    custom-class="doc-dataset-create-modal"
    show-fullscreen
    @close="$emit('close')"
  >
    <div class="doc-dataset-create-form com-setting-form">
      <!-- 기본 정보 -->
      <DocDatasetBasicInfo
        :model-value="formData"
        :collapsed="sectionCollapsed[0]"
        @update:model-value="Object.assign(formData, $event)"
        @update:collapsed="sectionCollapsed[0] = $event"
      />

      <!-- 데이터 소스 선택 -->
      <DocDatasetSourceSelect
        :model-value="formData"
        :doc-list="selectedDatasetDocList ?? []"
        :url-list="selectedDatasetUrlList ?? []"
        :collapsed="sectionCollapsed[1]"
        @update:model-value="Object.assign(formData, $event)"
        @update:collapsed="sectionCollapsed[1] = $event"
      />

      <!-- 전처리 옵션 설정 -->
      <DocDatasetPreprocess
        :model-value="formData"
        :collapsed="sectionCollapsed[2]"
        :mode="mode"
        :prof-dist="docProfDist"
        :initial-chunk-mode="initialChunkMode"
        @update:model-value="Object.assign(formData, $event)"
        @update:collapsed="sectionCollapsed[2] = $event"
      />

      <!-- 임베딩 및 벡터DB -->
      <DocDatasetEmbedding
        :model-value="formData"
        :embedding-model-options="embeddingModelOptions"
        :vector-db-options="vectorDbOptions"
        :collapsed="sectionCollapsed[5]"
        @update:model-value="Object.assign(formData, $event)"
        @update:collapsed="sectionCollapsed[5] = $event"
      />
    </div>

    <template #footer>
      <div class="doc-dataset-create-footer">
        <UiButton
          variant="line-secondary"
          size="md"
          @click="$emit('close')"
        >
          취소
        </UiButton>
        <div class="doc-dataset-create-footer-right">
          <UiButton
            variant="primary-line"
            size="md"
            :disabled="isSaveLaterDisabled"
            @click="onSaveLater"
          >
            저장 후 나중에 구축
          </UiButton>
          <UiButton
            variant="primary"
            size="md"
            :disabled="isBuildStartDisabled"
            @click="onBuildStart"
          >
            데이터셋 구축 시작
          </UiButton>
        </div>
      </div>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import { toRaw } from 'vue'
import DocDatasetBasicInfo from '~/components/doc-dataset/DocDatasetBasicInfo.vue'
import DocDatasetSourceSelect from '~/components/doc-dataset/DocDatasetSourceSelect.vue'
import DocDatasetPreprocess from '~/components/doc-dataset/DocDatasetPreprocess.vue'
import DocDatasetEmbedding from '~/components/doc-dataset/DocDatasetEmbedding.vue'
import type { DocDatasetForm } from '~/types/doc-dataset'
const {
  selectedDatasetDocList,
  selectedDatasetUrlList,
  formData,
  getDefaultForm,
  embeddingModelOptions,
  vectorDbOptions,
  handleSelectCodeOptions,
  sectionCollapsed,
  validate,
  hasBuildConfigChanges,
  docProfDist,
  handleSelectDocProfDist,
  initialChunkMode,
} = useDocDatasetStore()

const props = defineProps<{
  isOpen: boolean
  mode?: 'create' | 'edit'
  initialFormData?: Partial<DocDatasetForm>
}>()

const emit = defineEmits<{
  close: []
  save: [data: DocDatasetForm, startBuild: boolean]
}>()

// 모달 열릴 때 폼 초기화 + 데이터 로드
watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      Object.assign(formData, getDefaultForm())
      if (props.mode === 'edit' && props.initialFormData) {
        Object.assign(formData, props.initialFormData)
      }
      Object.assign(sectionCollapsed, [false, true, true, true, true, true])
    }
  },
)

// 선택 문서(수동 + URL)가 바뀌면 청킹 프로파일 분포 다시 조회 — 모달이 열린 동안만
watch(
  () => [
    props.isOpen,
    [...(formData.selectedDocFileIds ?? [])].join(','),
    [...(formData.selectedUrlIds ?? [])].join(','),
  ],
  () => {
    if (!props.isOpen) return
    handleSelectDocProfDist(formData)
  },
)

onMounted(() => {
  handleSelectCodeOptions()
})

// 저장 스냅샷 — reactive spread 시 selectedDocFileIds 등 배열이 비는 이슈 방지
const snapshotFormData = (): DocDatasetForm => {
  const raw = toRaw(formData)
  return {
    ...raw,
    selectedDocFileIds: [...(raw.selectedDocFileIds ?? [])],
    selectedUrlIds: [...(raw.selectedUrlIds ?? [])],
  }
}

const isBuildStartDisabled = computed(() => {
  if (props.mode !== 'edit') return false
  return !hasBuildConfigChanges(formData)
})

// 수정 중 청킹 방식을 바꿨으면 바로 구축해야 한다 — 나중에 구축하면 방식 변경을 알 수 없어 전체 재구축이 빠진다
const isSaveLaterDisabled = computed(() => props.mode === 'edit' && formData.chunkMode !== initialChunkMode.value)

// ===== 액션 =====
const onSaveLater = () => {
  if (isSaveLaterDisabled.value) return
  if (!validate()) return
  emit('save', snapshotFormData(), false)
}

const onBuildStart = () => {
  if (isBuildStartDisabled.value) return
  if (!validate()) return
  emit('save', snapshotFormData(), true)
}
</script>
