<template>
  <UiModal
    :is-open="isOpen"
    :title="editingDocFileId ? '파일 수정' : '파일 추가'"
    position="right"
    @close="$emit('close')"
  >
    <div class="com-setting-form">
      <!-- 섹션 1: 기본 정보 -->
      <section class="com-setting-section repo-file-form-section">
        <div class="com-setting-section-header">
          <span class="com-setting-section-title">기본 정보</span>
          <span class="repo-file-form-section-sub">문서를 찾고 관리하는 데 쓰는 정보</span>
        </div>
        <div class="com-setting-section-body">
          <!-- 어떤 파일인지 먼저 보이게 파일명·첨부를 맨 위에 둔다 -->
          <div
            v-if="editingDocFileId"
            class="url-reg-field"
          >
            <label class="url-reg-label">파일명</label>
            <UiInput
              :model-value="editingFileName"
              size="md"
              readonly
            />
          </div>
          <div
            v-else
            class="url-reg-field"
          >
            <label class="url-reg-label">파일 첨부 <span class="required">*</span></label>
            <UiFileUpload
              v-model="fileUploadModalFilesModel"
              :multiple="true"
              :max-files="fileUploadMax"
              :max-file-size="fileUploadMaxSize"
              :accept="fileAccept"
              :allowed-extensions="fileUploadAllowedExt"
              :hint="fileUploadHint"
            />
          </div>

          <div
            v-if="editingDocFileId"
            class="url-reg-field"
          >
            <label class="url-reg-label">문서 제목 <span class="required">*</span></label>
            <UiInput
              v-model="formDocTitleModel"
              :max-length="300"
              size="md"
              placeholder="문서 제목"
            />
          </div>
          <div
            v-else-if="fileUploadModalFiles.length"
            class="url-reg-field"
          >
            <label class="url-reg-label">문서 제목 <span class="required">*</span></label>
            <UiInput
              v-for="(file, idx) in fileUploadModalFiles"
              :key="`${file.name}-${idx}`"
              :model-value="fileTitles[idx] ?? ''"
              :max-length="300"
              size="md"
              :placeholder="file.name"
              @update:model-value="onFileTitleUpdate(idx, String($event ?? ''))"
            />
          </div>
          <div
            v-else
            class="url-reg-field"
          >
            <label class="url-reg-label">문서 제목 <span class="required">*</span></label>
            <UiInput
              v-model="formDocTitleModel"
              :max-length="300"
              size="md"
              placeholder="문서 제목"
            />
          </div>

          <div class="url-reg-field url-reg-row">
            <div class="url-reg-col">
              <label class="url-reg-label">카테고리 <span class="required">*</span></label>
              <UiSelect
                v-model="formCategoryIdModel"
                :options="categoryOptions"
                size="md"
                placeholder="카테고리 선택"
              />
            </div>
            <div class="url-reg-col">
              <label class="url-reg-label">언어 <span class="required">*</span></label>
              <UiMultiSelect
                :model-value="selectedDocLangs"
                :options="docLangOptions"
                size="md"
                placeholder="언어 선택"
                @update:model-value="onUpdateDocLangs"
              />
            </div>
          </div>
          <div class="url-reg-field url-reg-row">
            <div class="url-reg-col">
              <label class="url-reg-label">보안등급 <span class="required">*</span></label>
              <UiSelect
                v-model="formSecLvlModel"
                :options="secLvlOptions"
                size="md"
                placeholder="보안등급 선택"
              />
            </div>
            <div class="url-reg-col">
              <label class="url-reg-label">문서 출처</label>
              <UiInput
                v-model="formDocSrcModel"
                :max-length="500"
                size="md"
                placeholder="https://"
              />
            </div>
          </div>
          <div class="url-reg-field">
            <label class="url-reg-label">문서 설명</label>
            <UiTextarea
              v-model="formDocDescModel"
              :max-length="500"
              placeholder="문서 설명을 입력하세요"
              size="md"
              :rows="4"
              border
            />
          </div>
          <div class="url-reg-field">
            <label class="url-reg-label">키워드</label>
            <UiInput
              v-model="formKeywordsModel"
              :max-length="500"
              size="md"
              placeholder="쉼표(,)로 구분"
            />
          </div>
        </div>
      </section>

      <!-- 섹션 2: 데이터셋 연결 — 데이터셋 기능 권한이 없거나 선택지가 없으면 숨김 -->
      <section
        v-if="datasetOptions.length"
        class="com-setting-section repo-file-form-section"
      >
        <div class="com-setting-section-header">
          <span class="com-setting-section-title">데이터셋 연결</span>
          <span class="repo-file-form-section-sub">선택 사항</span>
        </div>
        <div class="com-setting-section-body">
          <div class="url-reg-field">
            <UiMultiSelect
              :model-value="formDatasetIds"
              :options="datasetOptions"
              size="md"
              placeholder="연결할 데이터셋 선택"
              @update:model-value="onUpdateDatasetIds"
            />
            <!-- UiMultiSelect 에 desc 속성이 없어 같은 도메인 안내 클래스(.url-reg-desc) 사용 -->
            <p class="url-reg-desc">
              구축 완료된 데이터셋은 저장 즉시 괄호 안 청킹 방식으로 추가 구축됩니다. "연결만"은 구축 전이라 연결만
              됩니다.
            </p>
          </div>
          <!-- 선택한 데이터셋 요약 — 청킹 방식과 즉시 구축 여부 -->
          <div
            v-if="selectedDatasets.length"
            class="repo-file-form-linked"
          >
            <span
              v-for="ds in selectedDatasets"
              :key="ds.value"
              class="repo-file-form-linked-chip"
              :class="{ 'is-built': ds.isBuilt }"
            >
              {{ ds.dsNm }}
              <em>{{ ds.chunkLabel }} · {{ ds.isBuilt ? '즉시 구축' : '연결만' }}</em>
            </span>
          </div>
        </div>
      </section>
    </div>
    <template #footer>
      <div class="modal-side-footer">
        <UiButton
          variant="line-secondary"
          size="md"
          @click="$emit('close')"
        >
          취소
        </UiButton>
        <UiButton
          variant="primary"
          size="md"
          @click="$emit('submit')"
        >
          저장
        </UiButton>
      </div>
    </template>
  </UiModal>
</template>

<script setup lang="ts">
import type { DatasetLinkOption } from '~/types/repository'

interface SelectOption {
  label: string
  value: string
}

const props = defineProps<{
  isOpen: boolean
  editingDocFileId: string
  editingFileName: string
  formCategoryId: string
  formSecLvl: string
  formDocTitle: string
  formDocLang: string
  fileTitles: string[]
  formDocDesc: string
  formKeywords: string
  formDocSrc: string
  formDatasetIds: string[]
  fileUploadModalFiles: File[]
  categoryOptions: SelectOption[]
  datasetOptions: DatasetLinkOption[]
  secLvlOptions: SelectOption[]
  docLangOptions: SelectOption[]
  fileUploadAllowedExt: string[]
  fileUploadMax: number
  fileUploadMaxSize: number
  fileAccept: string
}>()

const emit = defineEmits<{
  close: []
  submit: []
  'update:formCategoryId': [value: string]
  'update:formSecLvl': [value: string]
  'update:formDocTitle': [value: string]
  'update:formDocLang': [value: string]
  'update:fileTitles': [value: string[]]
  'update:formDocDesc': [value: string]
  'update:formKeywords': [value: string]
  'update:formDocSrc': [value: string]
  'update:formDatasetIds': [value: string[]]
  'update:fileUploadModalFiles': [value: File[]]
}>()

const formCategoryIdModel = computed({
  get: () => props.formCategoryId,
  set: (value: string) => emit('update:formCategoryId', value),
})

const formSecLvlModel = computed({
  get: () => props.formSecLvl,
  set: (value: string) => emit('update:formSecLvl', value),
})

const formDocTitleModel = computed({
  get: () => props.formDocTitle,
  set: (value: string) => emit('update:formDocTitle', value),
})

/** formDocLang은 선택한 언어 코드를 쉼표로 이은 문자열 (예: "001,002") */
const selectedDocLangs = computed(() => props.formDocLang.split(',').filter(Boolean))

const onUpdateDocLangs = (values: Array<string | number>) => {
  const picked = values.map(String)
  emit(
    'update:formDocLang',
    props.docLangOptions
      .map((o) => o.value)
      .filter((v) => picked.includes(v))
      .join(','),
  )
}

/** 선택한 데이터셋 — 선택 순서대로 칩 표시 */
const selectedDatasets = computed(() =>
  props.formDatasetIds
    .map((id) => props.datasetOptions.find((o) => o.value === id))
    .filter((o): o is DatasetLinkOption => Boolean(o)),
)

const onUpdateDatasetIds = (values: Array<string | number>) => {
  emit('update:formDatasetIds', values.map(String))
}

const onFileTitleUpdate = (idx: number, value: string) => {
  const next = [...props.fileTitles]
  next[idx] = value
  emit('update:fileTitles', next)
}

const formDocDescModel = computed({
  get: () => props.formDocDesc,
  set: (value: string) => emit('update:formDocDesc', value),
})

const formKeywordsModel = computed({
  get: () => props.formKeywords,
  set: (value: string) => emit('update:formKeywords', value),
})

const formDocSrcModel = computed({
  get: () => props.formDocSrc,
  set: (value: string) => emit('update:formDocSrc', value),
})

const fileUploadModalFilesModel = computed({
  get: () => props.fileUploadModalFiles,
  set: (value: File[]) => emit('update:fileUploadModalFiles', value),
})

const fileUploadAllowedExtText = computed(() => {
  if (!props.fileUploadAllowedExt.length) return '-'
  return props.fileUploadAllowedExt.map((ext) => (ext.startsWith('.') ? ext : `.${ext}`)).join(', ')
})

const fileUploadMaxSizeText = computed(() => {
  const mb = Math.floor(props.fileUploadMaxSize / (1024 * 1024))
  return `${mb}MB`
})

const fileUploadHint = computed(
  () => `파일당 최대 ${fileUploadMaxSizeText.value}\n첨부 가능 확장자: ${fileUploadAllowedExtText.value}`,
)
</script>
