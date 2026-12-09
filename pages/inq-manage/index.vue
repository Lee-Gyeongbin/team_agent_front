<template>
  <div class="notice-index inq-manage-index wide-center">
    <div class="notice-header flex justify-between items-center">
      <p class="notice-description">문의사항을 확인하고 답변·처리상태를 관리합니다.</p>
      <div class="right-grp flex items-center">
        <UiButton
          class="role-excel-button"
          variant="outline"
          size="md"
          @click="onDownloadInqManageExcel"
        >
          <template #icon-left
            ><img
              :src="excelIcon"
              class="role-excel-icon"
              alt=""
          /></template>
          엑셀다운로드
        </UiButton>
        <p class="total">
          총 <strong>{{ totalCount }}건</strong>
        </p>
        <div class="notice-input-grp shrink-0 grow-1 max-w-280">
          <UiInput
            v-model="searchKeyword"
            type="search"
            size="sm"
            placeholder="제목, 내용 또는 작성자 검색"
            @search="onSearch"
            @enter="onSearch"
          />
        </div>
        <div class="notice-select-grp inq-filter-grp shrink-0">
          <span class="inq-filter-label">구분</span>
          <div class="inq-filter-select">
            <UiSelect
              v-model="searchCatCd"
              :options="listCatOptions"
              placeholder="구분 선택"
              size="sm"
            />
          </div>
        </div>
        <div class="notice-select-grp inq-filter-grp shrink-0">
          <span class="inq-filter-label">처리상태</span>
          <div class="inq-filter-select">
            <UiSelect
              v-model="searchStatusCd"
              :options="listStatusOptions"
              placeholder="처리상태 선택"
              size="sm"
            />
          </div>
        </div>
        <div class="notice-btn-grp flex items-center shrink-0">
          <UiButton
            variant="outline"
            size="sm"
            @click="handleSelectInqManageList"
          >
            <template #icon-left>
              <UiIcon
                name="refresh-cw"
                size="16"
              />
            </template>
            새로고침
          </UiButton>
        </div>
      </div>
    </div>

    <div class="notice-list-panel">
      <div class="notice-content">
        <UiLoading
          v-if="isLoading"
          overlay
          text="문의사항을 불러오는 중..."
        />

        <div
          v-else-if="errorMessage"
          class="notice-error"
        >
          <p class="notice-error__message">{{ errorMessage }}</p>
          <UiButton
            variant="outline"
            size="md"
            @click="handleSelectInqManageList"
          >
            다시 시도
          </UiButton>
        </div>

        <UiEmpty
          v-else-if="totalCount === 0"
          icon="icon-search"
          :title="emptyTitle"
        />

        <div
          v-else
          class="notice-table-stack"
        >
          <div class="notice-table-wrap">
            <UiTable
              :columns="inqColumns"
              :data="inqList"
              sticky-header
            >
              <template #cell-inqId="{ row }">
                {{ getInqManageOrderLabel(row as InqRow) }}
              </template>
              <template #cell-title="{ row }">
                <button
                  type="button"
                  class="notice-title-btn"
                  @click.stop="onOpenInqManageDetail(row as InqRow)"
                >
                  <!-- 비밀글 — 제목 앞 자물쇠 -->
                  <UiIcon
                    v-if="(row as InqRow).secretYn === 'Y'"
                    class="inq-secret-icon"
                    name="lock"
                    size="14"
                    :stroke-width="1.5"
                    color="muted"
                    role="img"
                    aria-label="비밀글"
                  />
                  <span class="notice-title-text">{{ getInqTitleLabel(row as InqRow) }}</span>
                </button>
              </template>
              <template #cell-createDt="{ row }">
                {{ toInqDateOnly((row as InqRow).createDt) }}
              </template>
              <template #cell-statusNm="{ row }">
                <!-- 사용하지 않는 처리상태 코드는 이름이 비어 오므로 배지를 그리지 않는다 -->
                <UiBadge
                  v-if="(row as InqRow).statusNm"
                  :variant="getInqStatusVariant(getStatusFlag((row as InqRow).statusCd))"
                  size="sm"
                >
                  {{ (row as InqRow).statusNm }}
                </UiBadge>
              </template>
            </UiTable>
          </div>

          <div class="notice-pagination-stack">
            <UiPagination
              v-if="totalPages > 1"
              v-model="page"
              :total-count="totalCount"
              :page-size="pageSize"
              total-label="개 문의사항"
              align="center"
              class="notice-pagination"
            />
          </div>
        </div>
      </div>
    </div>

    <InqManageDetailPanel
      ref="detailPanel"
      :is-open="isDetailOpen"
      :inq="selectedInq"
      :files="inqFiles"
      :answers="orderedAnswers"
      :composer="composer"
      :answer-draft="answerDraft"
      :is-saving="isSavingAnswer"
      :status-flag="getStatusFlag(selectedInq?.statusCd)"
      :status-draft="statusDraft"
      :status-options="adminStatusOptions"
      :can-save-status="canSaveStatus"
      :has-func="hasFunc"
      :fetch-preview="fetchInqManageFilePreview"
      @close="onCloseInqManageDetail()"
      @delete="onDeleteInqManage"
      @download-file="onDownloadInqManageFile"
      @update:status-draft="(value) => (statusDraft = value)"
      @update:answer-draft="onChangeAnswerDraft"
      @save="onSaveDetail"
      @start-edit="onStartEditAnsr"
      @update:composer-text="onChangeComposerText"
      @save-composer="onSaveComposer"
      @cancel-composer="onCancelComposer"
    />
  </div>
</template>

<script setup lang="ts">
import excelIcon from '~/assets/icons/svg/xlsx_icon.svg'
import {
  UiInput,
  UiSelect,
  UiButton,
  UiIcon,
  UiLoading,
  UiTable,
  UiPagination,
  UiBadge,
  UiEmpty,
} from '@leechanyong/ispark-ui'
import type { InqManageSaveField, InqRow } from '~/types/inq'
import { inqColumns } from '~/types/inq'
import { getInqStatusVariant, getInqTitleLabel, toInqDateOnly } from '~/utils/inq/inqUtil'

const {
  inqList,
  totalCount,
  totalPages,
  currentPage,
  searchKeyword,
  searchCatCd,
  searchStatusCd,
  isLoading,
  errorMessage,
  emptyTitle,
  listCatOptions,
  listStatusOptions,
  isDetailOpen,
  selectedInq,
  inqFiles,
  orderedAnswers,
  composer,
  answerDraft,
  isSavingAnswer,
  statusDraft,
  adminStatusOptions,
  canSaveStatus,
  hasFunc,
  handleSelectInqManageOptions,
  handleSelectInqManageList,
  getInqManageOrderLabel,
  getStatusFlag,
  pageSize,
  onDownloadInqManageExcel,
  onOpenInqManageDetail,
  onCloseInqManageDetail,
  onDeleteInqManage,
  onChangeAnswerDraft,
  onSaveInqManage,
  onStartEditAnsr,
  onChangeComposerText,
  onCancelComposer,
  onSaveComposer,
  onDownloadInqManageFile,
  fetchInqManageFilePreview,
} = useInqManageStore()

const page = computed({
  get: () => currentPage.value,
  set: (value: number) => {
    currentPage.value = value
    handleSelectInqManageList()
  },
})

// 상세 하단 저장 — 확인에 걸리면 해당 칸(답변 등록칸 / 처리상태)으로 포커스
const detailPanel = ref<{ focusField: (field: InqManageSaveField) => void } | null>(null)
const onSaveDetail = async () => {
  const invalidField = await onSaveInqManage()
  if (invalidField) detailPanel.value?.focusField(invalidField)
}

const onSearch = () => {
  currentPage.value = 1
  handleSelectInqManageList()
}

// 구분·처리상태 필터 변경 시 1페이지부터 재조회
watch([searchCatCd, searchStatusCd], () => {
  currentPage.value = 1
  handleSelectInqManageList()
})

// 알림에서 넘어온 refId(문의 ID)가 있으면 해당 문의 상세를 바로 연다
const route = useRoute()
const router = useRouter()
const openInqByRefId = async () => {
  const { refId, ...query } = route.query
  delete query.commentId
  if (typeof refId !== 'string' || !refId) return
  await router.replace({ query })
  await onOpenInqManageDetail({ inqId: refId })
}

// 이미 이 화면에 있을 때 알림을 눌러도 상세가 열리도록 쿼리 변경을 감시
watch(() => route.query.refId, openInqByRefId)

onMounted(async () => {
  await handleSelectInqManageOptions()
  await handleSelectInqManageList()
  await openInqByRefId()
})

definePageMeta({ layout: 'default', permission: 'read' })
</script>
