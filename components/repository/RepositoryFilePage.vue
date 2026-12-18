<template>
  <div class="repository-file-tab">
    <div class="document-toolbar flex flex-wrap items-center">
      <UiInput
        v-model="fileSearchKeyword"
        type="search"
        placeholder="제목 또는 파일명으로 검색..."
        class="document-search-input"
        @search="onFileSearch"
        @enter="onFileSearch"
      />
      <UiButton
        variant="primary"
        size="md"
        class="btn-register-document"
        @click="openRegisterModal"
      >
        <template #icon-left>
          <i class="icon icon-plus size-16" />
        </template>
        파일 추가
      </UiButton>
    </div>

    <section class="repository-content-wrapper flex">
      <aside class="category-panel">
        <div class="category-panel-header flex justify-between items-center">
          <div class="flex items-center gap-2">
            <span class="category-panel-title">카테고리</span>
            <UiButton
              icon-only
              variant="ghost"
              size="xxs"
              class="btn-add-category"
              @click="onToggleExpandAll"
            >
              <template #icon-left>
                <i class="icon icon-sliders size-16" />
              </template>
            </UiButton>
          </div>
          <UiButton
            icon-only
            variant="ghost"
            size="xxs"
            class="btn-add-category"
            @click="toggleCategoryInput"
          >
            <template #icon-left>
              <i class="icon icon-plus-medium size-16" />
            </template>
          </UiButton>
        </div>
        <div
          v-if="isCategoryInputVisible && !categoryInputParentId"
          class="category-input-wrap"
        >
          <UiInput
            ref="categoryInputRef"
            v-model="categoryInputValue"
            :placeholder="categoryInputPlaceholder"
            size="sm"
            @enter="onCategoryInputEnter"
          />
        </div>
        <div class="category-tree-wrap">
          <ul class="category-tree">
            <CategoryTreeNode
              v-for="cat in filteredCategoryList"
              :key="cat.categoryId"
              :item="cat"
              :depth="1"
              selectable
              :max-category-depth="5"
              :selected-ids="selectedCategoryIds"
              :show-check-icon="false"
              :editing-category-id="editingCategoryId"
              :editing-name="editingName"
              :menu-items="categoryMenuItems"
              :is-category-input-visible="isCategoryInputVisible"
              :category-input-parent-id="categoryInputParentId"
              :category-input-value="categoryInputValue"
              :category-input-placeholder="categoryInputPlaceholder"
              :dragging-id="draggingCategoryId"
              @toggle="toggleExpand"
              @select="onCategorySelect"
              @menu-select="onCategoryMenuSelect"
              @update:editing-name="editingName = $event"
              @save-rename="saveCategoryRename"
              @update:category-input-value="categoryInputValue = $event"
              @add-subcategory="onCategoryInputEnter"
              @reorder="onTreeReorder"
              @drag-start="onTreeDragStart"
              @drag-end="onTreeDragEnd"
            />
          </ul>
        </div>
      </aside>

      <div class="document-panel">
        <div
          v-if="fileLibraryError"
          class="repository-file-error flex flex-col items-center gap-3 py-8"
        >
          <p class="text-error">{{ fileLibraryError }}</p>
          <UiButton
            variant="line-secondary"
            size="sm"
            @click="handleSelectFileLibraryList"
          >
            다시 시도
          </UiButton>
        </div>

        <template v-else>
          <div class="file-filter-bar flex items-center justify-end">
            <!-- 청킹 프로파일 필터 칩 (/chunk-profile 조회 권한자만, 삭제된 파일 보기에서는 숨김) -->
            <div
              v-if="isChunkProfileVisible && !isShowDeletedFiles"
              class="repo-prof-chip-grp"
            >
              <button
                v-for="chip in chunkProfChips"
                :key="chip.value || 'ALL'"
                type="button"
                class="repo-prof-chip"
                :class="{ 'is-active': fileChunkProfFilter === chip.value }"
                @click="onChangeChunkProfFilter(chip.value)"
              >
                <ChunkProfileBadge
                  v-if="chip.profCd"
                  :prof-cd="chip.profCd"
                  size="sm"
                />
                <UiIcon
                  v-else-if="chip.value === CHUNK_PROFILE_FILTER.MANUAL"
                  name="pencil-line"
                  size="12"
                />
                <span>{{ chip.label }}</span>
                <span
                  v-if="chip.count !== null"
                  class="repo-prof-chip-count"
                >
                  {{ chip.count }}
                </span>
              </button>
            </div>
            <label class="batch-deleted-toggle flex items-center gap-1">
              <UiCheckbox
                :model-value="isShowDeletedFiles"
                @update:model-value="onToggleDeletedFiles"
              />
              <span>삭제된 파일 보기</span>
            </label>
          </div>
          <UiLoading
            v-if="fileLibraryLoading"
            text="불러오는 중..."
          />
          <template v-else-if="fileLibraryList.length === 0">
            <UiEmpty description="등록된 파일이 없습니다." />
          </template>
          <template v-else>
            <div class="document-batch-bar flex items-center">
              <p class="batch-count">
                <span class="point-color">{{ selectedFileIds.length }}개</span> 선택됨
              </p>
              <UiButton
                variant="line-secondary"
                size="xxs"
                class="batch-bar-btn type-danger"
                :disabled="selectedFileIds.length === 0"
                @click="onBatchDelete"
              >
                <template #icon-left>
                  <i class="icon icon-trashcan size-12" />
                </template>
                삭제
              </UiButton>
            </div>
            <div class="document-table-wrap">
              <UiTable
                :columns="fileTableColumns"
                :data="fileLibraryList"
                sticky-header
                clickable
                empty-text=""
                @row-click="onFileTableRowClick"
              >
                <template #header-select>
                  <UiCheckbox
                    :model-value="isAllFileRowsSelected"
                    @update:model-value="toggleSelectAllFiles"
                  />
                </template>
                <template #cell-docTitle="{ row }">
                  <div class="cell-document flex items-center doc-name-grp">
                    <div class="doc-name-stack">
                      <UiTooltip
                        font-size="11px"
                        side="bottom"
                        align="start"
                        :content="docTitleText(row)"
                        content-class="repository-doc-title-tooltip"
                      >
                        <span
                          class="doc-name"
                          :class="{ 'doc-name-deleted': isShowDeletedFiles }"
                        >
                          {{ docTitleText(row) }}
                        </span>
                      </UiTooltip>
                    </div>
                    <button
                      type="button"
                      class="btn-doc-title"
                      title="미리보기"
                      @click.stop="onFileNamePreview(row)"
                    >
                      <i class="icon icon-view size-16"></i>
                    </button>
                    <button
                      type="button"
                      class="btn-doc-title"
                      title="다운로드"
                      @click.stop="onFileNameDownload(row)"
                    >
                      <i class="icon icon-download size-16"></i>
                    </button>
                  </div>
                </template>
                <template #cell-fileName="{ value }">
                  <span
                    class="repository-file-type"
                    :title="String(value ?? '')"
                  >
                    {{ String(value ?? '').trim() || '-' }}
                  </span>
                </template>
                <template #cell-docLang="{ value }">
                  <span class="repository-file-type">{{ docLangLabel(value) }}</span>
                </template>
                <template #cell-fileType="{ value }">
                  <span class="repository-file-type">{{ formatFileTypeLabel(String(value ?? '')) }}</span>
                </template>
                <template #cell-fileSize="{ value }">
                  <span class="repository-file-size">{{ formatFileSizeToMb(value) }}</span>
                </template>
                <template #cell-categoryName="{ value }">
                  <span class="repository-file-type">{{ String(value ?? '-').trim() || '-' }}</span>
                </template>
                <template #cell-chunkProf="{ row }">
                  <div
                    class="repo-prof-cell"
                    :class="{ 'is-editable': canEditChunkProfile }"
                    @click.stop="onChunkProfCellClick(row)"
                  >
                    <template v-if="row.chunkProfId">
                      <ChunkProfileBadge :prof-cd="toProfCd(row.profCd)" />
                      <span class="repo-prof-cell-name">{{ row.profNm }}</span>
                    </template>
                    <span
                      v-else
                      class="repo-prof-tag is-warn"
                    >
                      미배정
                    </span>
                    <span
                      v-if="row.profAssignTp === 'MANUAL'"
                      class="repo-prof-tag"
                    >
                      수동
                    </span>
                    <span
                      v-if="row.profMeasureErr"
                      class="repo-prof-tag"
                      :title="String(row.profMeasureErr)"
                    >
                      미지원 형식
                    </span>
                  </div>
                </template>
                <template #cell-ragUse="{ row }">
                  <UiTooltip
                    v-if="String(row.dsNm ?? '').trim()"
                    font-size="11px"
                    side="bottom"
                    align="center"
                    :content="String(row.dsNm ?? '')"
                  >
                    <span class="repository-rag-use">{{ Number(row.activeDsCnt ?? 0) }}개 사용</span>
                  </UiTooltip>
                  <span
                    v-else
                    class="repository-rag-use"
                  >
                    {{ Number(row.activeDsCnt ?? 0) }}개 사용
                  </span>
                </template>
                <template #cell-select="{ row }">
                  <div
                    class="cell-select-stop"
                    @click.stop
                  >
                    <UiCheckbox
                      :model-value="selectedFileIds.includes(String(row.docFileId ?? ''))"
                      @update:model-value="(v) => toggleSelectFileRow(String(row.docFileId ?? ''), v)"
                    />
                  </div>
                </template>
              </UiTable>
            </div>
            <UiPagination
              v-if="fileTotalCount > 0"
              v-model="filePageModel"
              :total-count="fileTotalCount"
              :page-size="filePageSize"
              total-label="개 파일"
              class="document-pagination"
            />
          </template>
        </template>
      </div>
    </section>

    <RepositoryFileFormModal
      v-model:form-category-id="formCategoryId"
      v-model:form-sec-lvl="formSecLvl"
      v-model:form-doc-title="formDocTitle"
      v-model:form-doc-lang="formDocLang"
      v-model:file-titles="fileTitles"
      v-model:form-doc-desc="formDocDesc"
      v-model:form-keywords="formKeywords"
      v-model:form-doc-src="formDocSrc"
      v-model:form-dataset-ids="formDatasetIds"
      v-model:file-upload-modal-files="fileUploadModalFiles"
      :is-open="isFormModalOpen"
      :editing-doc-file-id="editingDocFileId"
      :editing-file-name="editingFileName"
      :category-options="categoryOptions"
      :dataset-options="datasetLinkOptions"
      :sec-lvl-options="secLvlOptions"
      :doc-lang-options="docLangOptions"
      :file-upload-allowed-ext="FILE_UPLOAD_ALLOWED_EXT"
      :file-upload-max="FILE_UPLOAD_MAX"
      :file-upload-max-size="FILE_UPLOAD_MAX_SIZE"
      :file-accept="fileAccept"
      @close="closeFormModal"
      @submit="onSubmitForm"
    />

    <RepositoryChunkProfileModal
      v-if="isChunkProfModalOpen"
      :is-open="isChunkProfModalOpen"
      :doc-file-id="chunkProfModalDocFileId"
      :profile-list="chunkProfileList"
      @close="isChunkProfModalOpen = false"
      @saved="onChunkProfSaved"
    />

    <FilePreviewModal
      v-model:is-open="isFilePreviewOpen"
      v-model:doc-file-id="filePreviewDocFileId"
      :title="filePreviewTitle"
      :doc-file-options="filePreviewDocFileOptions"
      @close="onCloseFilePreview"
    />
  </div>
</template>

<script setup lang="ts">
import { UiLoading, UiEmpty, UiCheckbox, UiPagination, UiIcon } from '@leechanyong/ispark-ui'
import ChunkProfileBadge from '~/components/chunk-profile/ChunkProfileBadge.vue'
import RepositoryChunkProfileModal from '~/components/repository/RepositoryChunkProfileModal.vue'
import { usePermission } from '~/composables/com/usePermission'
import { CHUNK_PROFILE_FILTER, CHUNK_PROFILE_MENU_PATH } from '~/types/chunk-profile'
import { DOC_DATASET_MENU_PATH } from '~/types/repository'
import type { ChunkProfCd } from '~/types/chunk-profile'
import FilePreviewModal from '~/components/file/FilePreviewModal.vue'
import CategoryTreeNode from '~/components/repository/CategoryTreeNode.vue'
import RepositoryFileFormModal from '~/components/repository/RepositoryFileFormModal.vue'
import { useCategoryStore } from '~/composables/repository/useCategoryStore'
import { useRepositoryStore } from '~/composables/repository/useRepositoryStore'
import type { CategoryTreeItem, FileLibraryItem } from '~/types/repository'
import type { TableColumn } from '~/types/table'

const {
  fileSearchKeyword,
  fileSelectedCategoryId,
  fileLibraryList,
  fileTotalCount,
  fileCurrentPage,
  filePageSize,
  fileUseYn,
  fileLibraryLoading,
  fileLibraryError,
  handleSelectFileLibraryList,
  onFileSearch,
  handleSaveFileLibraryBatch,
  handleUpdateFileLibrary,
  handleDeleteFileLibraryBatch,
  handleDeleteFileLibraryPermanentBatch,
  handleOpenFileLibraryPreview,
  handleDownloadFileLibraryRow,
  isFilePreviewOpen,
  filePreviewDocFileId,
  filePreviewTitle,
  filePreviewDocFileOptions,
  onCloseFilePreview,
  fileChunkProfFilter,
  chunkProfileList,
  chunkProfileSummary,
  handleSelectChunkProfileFilterInfo,
  onChangeChunkProfFilter,
  datasetLinkOptions,
  handleSelectDatasetLinkOptions,
} = useRepositoryStore()

const {
  isCategoryInputVisible,
  categoryInputValue,
  categoryInputRef,
  categoryInputParentId,
  editingCategoryId,
  editingName,
  categoryInputPlaceholder,
  categoryMenuItems,
  filteredCategoryList,
  selectedCategoryIds,
  handleSelectCategoryList,
  toggleExpand,
  onCategorySelect,
  onCategoryMenuSelect,
  saveCategoryRename,
  toggleCategoryInput,
  onCategoryInputEnter,
  handleUpdateCategoryOrder,
} = useCategoryStore()

const draggingCategoryId = ref<string | null>(null)

const onTreeDragStart = (categoryId: string) => {
  draggingCategoryId.value = categoryId
}

const onTreeDragEnd = () => {
  draggingCategoryId.value = null
}

const onTreeReorder = async (payload: {
  draggedId: string
  targetId: string
  position: 'before' | 'after' | 'inside'
}) => {
  draggingCategoryId.value = null
  const ok = await handleUpdateCategoryOrder(payload)
  if (!ok) {
    await handleSelectCategoryList({ preserveFileSelection: true })
    return
  }
  openToast({ message: '카테고리 순서가 저장되었습니다.', type: 'success' })
}

const setAllExpanded = (list: CategoryTreeItem[], value: boolean) => {
  for (const item of list) {
    item.expanded = value
    if (item.children?.length) setAllExpanded(item.children, value)
  }
}

const allExpanded = ref(true)
const onToggleExpandAll = () => {
  allExpanded.value = !allExpanded.value
  setAllExpanded(filteredCategoryList.value, allExpanded.value)
}

const isFormModalOpen = ref(false)
const editingDocFileId = ref('')
const editingFileName = ref('')
const formCategoryId = ref('')
const formSecLvl = ref('001')
const formDocTitle = ref('')
const formDocLang = ref('')
/** 등록 모달 — 첨부 파일별 문서 제목 (fileUploadModalFiles와 같은 순서) */
const fileTitles = ref<string[]>([])
const formDocDesc = ref('')
const formKeywords = ref('')
const formDocSrc = ref('')
/** 등록 모달 — 파일을 연결할 데이터셋 ID (선택) */
const formDatasetIds = ref<string[]>([])
const fileUploadModalFiles = ref<File[]>([])
const selectedFileIds = ref<string[]>([])
const secLvlOptions = ref<{ label: string; value: string }[]>([{ label: '선택', value: '' }])
const docLangOptions = ref<{ label: string; value: string }[]>([])

// 확장자
const FILE_UPLOAD_ALLOWED_EXT: string[] = ['txt', 'pptx', 'pdf', 'docx', 'hwp', 'doc', 'ppt', 'xls', 'hwpx', 'xlsx']
const FILE_UPLOAD_MAX = 30
const FILE_UPLOAD_MAX_SIZE = 100 * 1024 * 1024
const fileAccept = '.txt,.pptx,.pdf,.docx,.hwp,.doc,.ppt,.xls,.hwpx,.xlsx'

const baseFileTableColumns: TableColumn[] = [
  { key: 'select', label: '', width: '48px', align: 'center', headerAlign: 'center' },
  { key: 'docTitle', label: '문서 제목', width: 'auto', align: 'left', headerAlign: 'center' },
  { key: 'fileName', label: '문서 파일명', width: '220px', align: 'left', headerAlign: 'center' },
  { key: 'docLang', label: '언어', width: '100px', align: 'center', headerAlign: 'center' },
  { key: 'fileSize', label: '크기', width: '80px', align: 'center', headerAlign: 'center' },
  { key: 'fileType', label: '형식', width: '70px', align: 'center', headerAlign: 'center' },
  { key: 'categoryName', label: '카테고리', width: '150px', align: 'left', headerAlign: 'center' },
  { key: 'createDt', label: '등록일', width: '120px', align: 'center', headerAlign: 'center' },
  { key: 'ragUse', label: 'RAG사용', width: '80px', align: 'center', headerAlign: 'center' },
]

// ===== 청킹 프로파일 =====
const { canRead, canFunc } = usePermission()
/** 프로파일 열·칩 표시 — /chunk-profile 조회 권한자만 (권한 없으면 프로파일 API가 403) */
const isChunkProfileVisible = computed(() => canRead(CHUNK_PROFILE_MENU_PATH))
/** 배정 변경 — /chunk-profile 기능 권한자만 */
const canEditChunkProfile = computed(() => canFunc(CHUNK_PROFILE_MENU_PATH))

const PROF_CDS: ChunkProfCd[] = ['T', 'F', 'D', 'S', 'N']
/** 표 셀 값(unknown) → 프로파일 문자. 알 수 없는 값이면 "" (미배정 배지) */
const toProfCd = (value: unknown): ChunkProfCd | '' => {
  const cd = String(value ?? '') as ChunkProfCd
  return PROF_CDS.includes(cd) ? cd : ''
}

const fileTableColumns = computed<TableColumn[]>(() => {
  if (!isChunkProfileVisible.value) return baseFileTableColumns
  const columns = [...baseFileTableColumns]
  const ragUseIndex = columns.findIndex((c) => c.key === 'ragUse')
  columns.splice(ragUseIndex, 0, {
    key: 'chunkProf',
    label: '청킹 프로파일',
    width: '170px',
    align: 'left',
    headerAlign: 'center',
  })
  return columns
})

interface ChunkProfChip {
  value: string
  label: string
  profCd: ChunkProfCd | ''
  /** null = 건수 모름 (요약 조회 실패) */
  count: number | null
}

/** 필터 칩 — 전체 / 프로파일별(판정 순서) / 미배정 / 수동 배정 */
const chunkProfChips = computed<ChunkProfChip[]>(() => {
  const summary = chunkProfileSummary.value
  const total = summary ? Number(summary.assignedDocCnt || 0) + Number(summary.unassignedDocCnt || 0) : null
  return [
    { value: CHUNK_PROFILE_FILTER.ALL, label: '전체', profCd: '', count: total },
    ...chunkProfileList.value.map((p) => ({
      value: p.profId,
      label: p.profNm,
      profCd: p.profCd,
      count: Number(p.docCnt || 0),
    })),
    {
      value: CHUNK_PROFILE_FILTER.UNASSIGNED,
      label: '미배정',
      profCd: '',
      count: summary ? Number(summary.unassignedDocCnt || 0) : null,
    },
    {
      value: CHUNK_PROFILE_FILTER.MANUAL,
      label: '수동 배정',
      profCd: '',
      count: summary ? Number(summary.manualDocCnt || 0) : null,
    },
  ]
})

const isChunkProfModalOpen = ref(false)
const chunkProfModalDocFileId = ref('')

/** 프로파일 셀 클릭 — 수정 권한자만 배정 모달. 행 클릭(파일 수정)으로 번지지 않게 stop 처리 */
const onChunkProfCellClick = (row: Record<string, unknown>) => {
  const docFileId = String((row as unknown as FileLibraryItem).docFileId ?? '').trim()
  if (!docFileId) return
  if (!canEditChunkProfile.value || isShowDeletedFiles.value) return
  chunkProfModalDocFileId.value = docFileId
  isChunkProfModalOpen.value = true
}

const onChunkProfSaved = async () => {
  await Promise.all([handleSelectFileLibraryList(), handleSelectChunkProfileFilterInfo()])
}

const categoryOptions = computed(() => {
  const options: { label: string; value: string }[] = [{ label: '선택', value: '' }]
  const walk = (items: CategoryTreeItem[] | undefined) => {
    if (!items?.length) return
    for (const item of items) {
      options.push({ label: item.categoryName, value: item.categoryId })
      if (item.children?.length) walk(item.children)
    }
  }
  walk(filteredCategoryList.value)
  return options
})

const filePageModel = computed({
  get: () => fileCurrentPage.value,
  set: (page: number) => {
    fileCurrentPage.value = page
    void handleSelectFileLibraryList()
  },
})

const isShowDeletedFiles = computed(() => fileUseYn.value === 'N')

const onToggleDeletedFiles = (checked: boolean) => {
  fileUseYn.value = checked ? 'N' : 'Y'
  // 삭제된 파일 보기에서는 프로파일 칩을 숨기므로 필터도 푼다
  fileChunkProfFilter.value = CHUNK_PROFILE_FILTER.ALL
  fileCurrentPage.value = 1
  selectedFileIds.value = []
  void handleSelectFileLibraryList()
}

watch([fileCurrentPage, fileSearchKeyword], () => {
  selectedFileIds.value = []
})

watch(fileLibraryList, (list) => {
  const valid = new Set(list.map((r) => String((r as FileLibraryItem).docFileId ?? '').trim()).filter(Boolean))
  selectedFileIds.value = selectedFileIds.value.filter((id) => valid.has(id))
})

const isAllFileRowsSelected = computed(() => {
  const rows = fileLibraryList.value
  if (rows.length === 0) return false
  const ids = rows.map((r) => String((r as FileLibraryItem).docFileId ?? '').trim()).filter(Boolean)
  if (ids.length === 0) return false
  return ids.length === selectedFileIds.value.length && ids.every((id) => selectedFileIds.value.includes(id))
})

const toggleSelectAllFiles = () => {
  const rows = fileLibraryList.value
  const ids = rows.map((r) => String((r as FileLibraryItem).docFileId ?? '').trim()).filter(Boolean)
  if (ids.length === 0) return
  selectedFileIds.value = isAllFileRowsSelected.value ? [] : [...ids]
}

const toggleSelectFileRow = (id: string, checked: boolean) => {
  if (checked) {
    if (!selectedFileIds.value.includes(id)) selectedFileIds.value = [...selectedFileIds.value, id]
  } else {
    selectedFileIds.value = selectedFileIds.value.filter((x) => x !== id)
  }
}

const formatFileTypeLabel = (t: string) => {
  if (t.includes('/')) return t.split('/').pop() || t
  return t
}

const formatFileSizeToMb = (value: unknown) => {
  const bytes = Number(value)
  if (!Number.isFinite(bytes) || bytes < 0) return '-'
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/** 문서 언어 공통코드 그룹 */
const DOC_LANG_CODE_GRP_ID = 'DC000002'

const loadSecLvlOptions = async () => {
  const codes = await getCodes('DC000001')
  secLvlOptions.value = [{ label: '선택', value: '' }, ...codes.map((c) => ({ label: c.codeNm, value: c.codeId }))]
}

const loadDocLangOptions = async () => {
  const codes = await getCodes(DOC_LANG_CODE_GRP_ID)
  docLangOptions.value = codes.map((c) => ({ label: c.codeNm, value: c.codeId }))
}

/** 제목이 없는 행(기존 데이터·URL 수집)은 파일명을 대신 표시 */
const docTitleText = (row: Record<string, unknown>) => String(row.docTitle ?? '').trim() || String(row.fileName ?? '')

/** 쉼표로 이은 언어 코드 → 코드명 나열 */
const docLangLabel = (value: unknown) => {
  const labels = String(value ?? '')
    .split(',')
    .map((code) => docLangOptions.value.find((o) => o.value === code.trim())?.label)
    .filter(Boolean)
  return labels.length ? labels.join(', ') : '-'
}

/** 첨부 파일이 바뀌면 제목 배열을 맞춘다 — 이미 입력한 제목은 유지, 새 파일은 확장자 뺀 파일명이 기본값 */
watch(fileUploadModalFiles, (files, prevFiles) => {
  const prevTitles = fileTitles.value
  // 파일을 붙이기 전에 미리 적어 둔 제목은 처음 첨부한 파일의 제목으로 쓴다
  const typedTitle = prevFiles.length === 0 ? formDocTitle.value.trim() : ''
  fileTitles.value = files.map((f, idx) => {
    const prevIdx = prevFiles.indexOf(f)
    if (prevIdx >= 0) return prevTitles[prevIdx] ?? ''
    return idx === 0 && typedTitle ? typedTitle : f.name.replace(/\.[^./\\]+$/, '')
  })
  if (typedTitle && files.length) formDocTitle.value = ''
})

const resetForm = () => {
  editingDocFileId.value = ''
  editingFileName.value = ''
  formCategoryId.value = fileSelectedCategoryId.value
  formSecLvl.value = '001'
  formDocTitle.value = ''
  formDocLang.value = ''
  fileTitles.value = []
  formDocDesc.value = ''
  formKeywords.value = ''
  formDocSrc.value = ''
  formDatasetIds.value = []
  fileUploadModalFiles.value = []
}

const openRegisterModal = () => {
  resetForm()
  loadDatasetLinkOptions()
  isFormModalOpen.value = true
}

// 데이터셋 선택은 /doc-dataset 기능 권한자만 (서버도 연결 변경 시 같은 권한을 검사)
const loadDatasetLinkOptions = () => {
  datasetLinkOptions.value = []
  if (canFunc(DOC_DATASET_MENU_PATH)) void handleSelectDatasetLinkOptions()
}

const openEditModal = (row: FileLibraryItem) => {
  editingDocFileId.value = String(row.docFileId ?? '')
  editingFileName.value = String(row.fileName ?? '')
  formCategoryId.value = String(row.categoryId ?? '')
  formSecLvl.value = String(row.secLvl ?? '001')
  formDocTitle.value = String(row.docTitle ?? '').trim() || String(row.fileName ?? '').replace(/\.[^./\\]+$/, '')
  formDocLang.value = String(row.docLang ?? '')
  formDocDesc.value = String(row.docDesc ?? '')
  formKeywords.value = String(row.keywords ?? '')
  formDocSrc.value = String(row.docSrc ?? '')
  formDatasetIds.value = String(row.dsIds ?? '')
    .split(',')
    .filter(Boolean)
  loadDatasetLinkOptions()
  isFormModalOpen.value = true
}

const closeFormModal = () => {
  isFormModalOpen.value = false
}

const onSubmitForm = async () => {
  if (!formCategoryId.value) {
    openToast({ message: '카테고리를 선택해 주세요.', type: 'warning' })
    return
  }
  if (!formDocLang.value) {
    openToast({ message: '언어를 하나 이상 선택해 주세요.', type: 'warning' })
    return
  }
  if (!formSecLvl.value) {
    openToast({ message: '보안등급을 선택해 주세요.', type: 'warning' })
    return
  }
  if (!editingDocFileId.value && fileUploadModalFiles.value.length === 0) {
    openToast({ message: '업로드할 파일을 선택해 주세요.', type: 'warning' })
    return
  }

  if (editingDocFileId.value ? !formDocTitle.value.trim() : fileTitles.value.some((t) => !t.trim())) {
    openToast({ message: '문서 제목을 입력해 주세요.', type: 'warning' })
    return
  }

  if (editingDocFileId.value) {
    const ok = await handleUpdateFileLibrary({
      docFileId: editingDocFileId.value,
      categoryId: formCategoryId.value,
      secLvl: formSecLvl.value,
      docTitle: formDocTitle.value.trim(),
      docLang: formDocLang.value,
      docDesc: formDocDesc.value,
      keywords: formKeywords.value,
      docSrc: formDocSrc.value,
      // 선택지를 못 불러온 상태(권한 없음·조회 실패)에서는 연결을 바꾸지 않는다
      datasetIdList: datasetLinkOptions.value.length > 0 ? formDatasetIds.value : undefined,
    })
    if (ok) closeFormModal()
    return
  }

  await handleSaveFileLibraryBatch(
    fileUploadModalFiles.value,
    {
      categoryId: formCategoryId.value,
      secLvl: formSecLvl.value,
      docLang: formDocLang.value,
      docDesc: formDocDesc.value,
      keywords: formKeywords.value,
      docSrc: formDocSrc.value,
    },
    fileTitles.value.map((t) => t.trim()),
    formDatasetIds.value,
  )
  closeFormModal()
}

const onFileTableRowClick = (row: Record<string, unknown>) => {
  const item = row as unknown as FileLibraryItem
  if (!String(item.docFileId ?? '').trim()) return
  openEditModal(item)
}

const onFileNamePreview = (row: Record<string, unknown>) => {
  handleOpenFileLibraryPreview(row as unknown as FileLibraryItem)
}

const onFileNameDownload = async (row: Record<string, unknown>) => {
  await handleDownloadFileLibraryRow(row as unknown as FileLibraryItem)
}

const onBatchDelete = async () => {
  if (selectedFileIds.value.length === 0) return
  if (isShowDeletedFiles.value) {
    const selectedIdSet = new Set(selectedFileIds.value)
    const hasRagUsedRow = fileLibraryList.value.some((row) => {
      const rowId = String((row as FileLibraryItem).docFileId ?? '').trim()
      if (!selectedIdSet.has(rowId)) return false
      return Number((row as FileLibraryItem).activeDsCnt ?? 0) > 0
    })
    if (hasRagUsedRow) {
      await openAlert({
        title: '파일 삭제',
        message: '사용하고 있는 데이터셋이 있어 삭제할 수 없습니다.',
      })
      return
    }
    const confirmed = await openConfirm({
      title: '파일 완전 삭제',
      message: `선택한 ${selectedFileIds.value.length}개 파일을 완전 삭제하시겠습니까?`,
    })
    if (!confirmed) return
    const deleted = await handleDeleteFileLibraryPermanentBatch([...selectedFileIds.value])
    if (deleted) selectedFileIds.value = []
    return
  }
  const selectedIdSet = new Set(selectedFileIds.value)
  const hasDatasetLinkedRow = fileLibraryList.value.some((row) => {
    const rowId = String((row as FileLibraryItem).docFileId ?? '').trim()
    if (!selectedIdSet.has(rowId)) return false
    return String((row as FileLibraryItem).dsNm ?? '').trim().length > 0
  })
  const confirmMessage = hasDatasetLinkedRow
    ? '기존에 이 파일로 데이터셋이 구축되어 있습니다.\n첨부파일을 삭제 처리하면 데이터셋 재구축이 필요합니다.\n계속하시겠습니까?'
    : `선택한 ${selectedFileIds.value.length}개 파일을 삭제하시겠습니까?`
  const confirmed = await openConfirm({
    title: '파일 삭제',
    message: confirmMessage,
  })
  if (!confirmed) return
  await handleDeleteFileLibraryBatch([...selectedFileIds.value])
  selectedFileIds.value = []
}

onMounted(async () => {
  await Promise.all([
    handleSelectCategoryList(),
    loadSecLvlOptions(),
    loadDocLangOptions(),
    isChunkProfileVisible.value ? handleSelectChunkProfileFilterInfo() : Promise.resolve(),
  ])
})
</script>

<style lang="scss" scoped>
.repository-file-tab {
  width: 100%;
}

.repository-file-name {
  flex: 1;
  min-width: 0;
  word-break: break-all;
}

.doc-name-deleted {
  color: var(--color-danger, #c62828);
}

.repository-file-type {
  display: block;
  width: 100%;
  min-width: 0;
  @include ellipsis(1);
}

.repository-rag-use {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
}

.cell-select-stop {
  display: flex;
  align-items: center;
  justify-content: center;
}

.text-error {
  color: var(--color-danger, #c62828);
}

.repository-file-error {
  border: 1px dashed var(--color-border-subtle, rgba(0, 0, 0, 0.12));
  border-radius: $border-radius-base;
}

.file-filter-bar {
  margin-bottom: 8px;
}

.batch-deleted-toggle {
  padding: 2px 0;
  color: var(--color-text-tertiary, #666);
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}
</style>
