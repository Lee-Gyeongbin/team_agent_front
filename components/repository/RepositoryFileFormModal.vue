<template>
  <UiModal
    :is-open="isOpen"
    :title="editingDocFileId ? '파일 수정' : '파일 추가'"
    position="right"
    @close="$emit('close')"
  >
    <div class="com-setting-form">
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
        v-else-if="!editingDocFileId && fileUploadModalFiles.length"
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
      <div class="url-reg-field">
        <label class="url-reg-label">카테고리 <span class="required">*</span></label>
        <UiSelect
          v-model="formCategoryIdModel"
          :options="categoryOptions"
          size="md"
          placeholder="카테고리 선택"
        />
      </div>
      <div class="url-reg-field">
        <label class="url-reg-label">언어 <span class="required">*</span></label>
        <UiMultiSelect
          :model-value="selectedDocLangs"
          :options="docLangOptions"
          size="md"
          placeholder="언어 선택"
          @update:model-value="onUpdateDocLangs"
        />
      </div>
      <div class="url-reg-field">
        <label class="url-reg-label">보안등급 <span class="required">*</span></label>
        <UiSelect
          v-model="formSecLvlModel"
          :options="secLvlOptions"
          size="md"
          placeholder="보안등급 선택"
        />
      </div>
      <div class="url-reg-field">
        <div class="flex items-center justify-between">
          <label class="url-reg-label">문서 설명</label>
        </div>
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
        <div class="flex items-center justify-between">
          <label class="url-reg-label">키워드</label>
        </div>
        <UiInput
          v-model="formKeywordsModel"
          :max-length="500"
          size="md"
          placeholder="쉼표(,)로 구분"
        />
      </div>
      <div class="url-reg-field">
        <label class="url-reg-label">문서 출처</label>
        <UiInput
          v-model="formDocSrcModel"
          :max-length="500"
          size="md"
          placeholder="https://"
        />
      </div>
      <div
        v-if="!editingDocFileId && datasetOptions.length"
        class="url-reg-field"
      >
        <label class="url-reg-label">데이터셋 연결</label>
        <UiMultiSelect
          :model-value="formDatasetIds"
          :options="datasetOptions"
          size="md"
          placeholder="연결할 데이터셋 선택 (선택)"
          @update:model-value="onUpdateDatasetIds"
        />
      </div>
      <div
        v-if="!editingDocFileId"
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
        <label class="url-reg-label">파일명</label>
        <UiInput
          :model-value="editingFileName"
          size="md"
          readonly
        />
      </div>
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
  datasetOptions: SelectOption[]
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
