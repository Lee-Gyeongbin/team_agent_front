<template>
  <div class="com-card-page wide-center">
    <!-- 헤더 -->
    <DocDatasetListHeader
      :active-count="activeCount"
      :total-count="datasetList.length"
      :summary="summary"
      @add="openCreateModal"
    />

    <!-- 로딩 -->
    <UiLoading
      v-if="isLoading"
      overlay
      text="데이터셋을 불러오는 중..."
    />

    <!-- 좌측 필터 + 데이터셋 테이블 -->
    <div
      v-else
      class="com-list-layout"
    >
      <ComListFilterPanel
        v-model="filters"
        :groups="filterGroups"
        :total-count="datasetList.length"
        hint="구축이 완료된 데이터셋만 사용으로 켤 수 있습니다."
      />

      <div class="com-table-wrap">
        <table
          v-if="viewList.length"
          class="com-table doc-dataset-table"
        >
          <!-- 모든 열에 폭을 주면 남는 폭이 열마다 비율로 나뉜다 (이름 열 하나에 몰리지 않게) -->
          <colgroup>
            <col style="width: 260px" />
            <col style="width: 140px" />
            <col style="width: 80px" />
            <col style="width: 84px" />
            <col style="width: 76px" />
            <col style="width: 160px" />
            <col style="width: 130px" />
            <col style="width: 100px" />
            <col style="width: 64px" />
            <col style="width: 190px" />
          </colgroup>
          <thead>
            <tr>
              <th>데이터셋</th>
              <th>구축 상태</th>
              <th class="is-num">청크 수</th>
              <th class="is-num">문서 / URL</th>
              <th class="is-num">검색 품질</th>
              <th>임베딩 · 벡터DB</th>
              <th>청킹</th>
              <th>최종 수정</th>
              <th class="is-center">사용</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="dataset in viewList"
              :key="dataset.datasetId"
              class="com-table-row"
              :class="{ 'is-off': dataset.useYn !== 'Y' }"
              @click="onEdit(dataset)"
            >
              <td>
                <p class="com-table-name">{{ dataset.dsNm }}</p>
                <p class="com-table-sub">{{ subText(dataset) }}</p>
              </td>

              <!-- 구축 상태: 구축중이면 진행률, 그 외 배지 -->
              <td>
                <div
                  v-if="toStatusKey(dataset) === STATUS.BUILDING"
                  class="doc-dataset-table-build"
                >
                  <div class="doc-dataset-table-build-top">
                    <span>벡터 생성</span>
                    <strong>{{ progressOf(dataset.datasetId) }}%</strong>
                  </div>
                  <div class="doc-dataset-table-progress">
                    <div
                      class="doc-dataset-table-progress-bar"
                      :style="{ width: `${progressOf(dataset.datasetId)}%` }"
                    />
                  </div>
                  <p class="doc-dataset-table-build-msg">
                    {{ buildMessageMap[dataset.datasetId] || '벡터 생성 작업이 진행 중입니다.' }}
                  </p>
                </div>
                <UiBadge
                  v-else
                  :variant="STATUS_META[toStatusKey(dataset)].variant"
                >
                  {{ STATUS_META[toStatusKey(dataset)].label }}
                </UiBadge>
              </td>

              <td
                class="is-num"
                :class="{ 'is-muted': !isBuilt(dataset) }"
              >
                {{ isBuilt(dataset) ? dataset.chunkCnt.toLocaleString() : '-' }}
              </td>
              <td class="is-num">{{ dataset.docCnt }} / {{ dataset.urlCnt }}</td>
              <td
                class="is-num"
                :class="{ 'is-muted': !isBuilt(dataset) }"
              >
                {{ isBuilt(dataset) ? `${dataset.srchQual}%` : '-' }}
              </td>
              <td>
                <p class="doc-dataset-table-meta">{{ dataset.embedModelNm || '-' }}</p>
                <p class="com-table-sub">{{ dataset.vectorDbNm || '-' }}</p>
              </td>
              <td>
                {{ isLlmChunk(dataset) ? 'LLM 청킹' : '문서별 프로파일' }}
                <NuxtLink
                  v-if="canReadChunkProfile && !isLlmChunk(dataset)"
                  :to="CHUNK_PROFILE_MENU_PATH"
                  class="doc-dataset-chunk-link"
                  @click.stop
                >
                  정책
                </NuxtLink>
              </td>
              <td class="is-muted">{{ dataset.modifyDt || '-' }}</td>

              <!-- 사용: 구축중이면 배지, 그 외 토글 -->
              <td
                class="com-table-ctrl is-center"
                @click.stop
              >
                <UiBadge
                  v-if="toStatusKey(dataset) === STATUS.BUILDING"
                  variant="info"
                >
                  구축중
                </UiBadge>
                <UiToggle
                  v-else
                  :model-value="dataset.useYn === 'Y'"
                  :disabled="!canToggle(dataset)"
                  :aria-label="`${dataset.dsNm} 사용`"
                  @update:model-value="
                    handleToggleActiveDocDataset(dataset.datasetId, dataset.useYn, dataset.datasetBuildStatusCd)
                  "
                />
              </td>

              <td
                class="com-table-ctrl"
                @click.stop
              >
                <div class="com-table-actions">
                  <UiButton
                    v-if="toStatusKey(dataset) === STATUS.BUILDING"
                    variant="danger-line"
                    size="xs"
                    @click="onStopBuild(dataset.datasetId)"
                  >
                    <template #icon-left>
                      <UiIcon
                        name="circle-stop"
                        size="14"
                      />
                    </template>
                    구축 중지
                  </UiButton>
                  <template v-else>
                    <UiButton
                      v-if="toStatusKey(dataset) !== STATUS.NONE"
                      variant="outline"
                      size="xs"
                      @click="onTest(dataset.datasetId)"
                    >
                      <template #icon-left>
                        <UiIcon
                          name="play"
                          size="14"
                        />
                      </template>
                      테스트
                    </UiButton>
                    <UiButton
                      variant="outline"
                      size="xs"
                      @click="onHistory(dataset.datasetId)"
                    >
                      <template #icon-left>
                        <UiIcon
                          name="history"
                          size="14"
                        />
                      </template>
                      변경이력
                    </UiButton>
                    <UiButton
                      variant="danger-line"
                      size="xs"
                      @click="onDelete(dataset.datasetId)"
                    >
                      <template #icon-left>
                        <UiIcon
                          name="trash-2"
                          size="14"
                        />
                      </template>
                      삭제
                    </UiButton>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- 필터 결과 0건 -->
        <UiEmpty
          v-else-if="datasetList.length"
          class="com-table-empty"
          icon="icon-search"
          title="조건에 맞는 데이터셋이 없습니다."
        />
        <!-- 등록 0건 -->
        <UiEmpty
          v-else
          class="com-table-empty"
          icon="icon-database"
          title="등록된 데이터셋이 없습니다."
          description="새 데이터셋을 생성하여 RAG 검색을 시작하세요."
        >
          <UiButton
            variant="primary"
            size="sm"
            @click="openCreateModal"
          >
            새 데이터셋 생성
          </UiButton>
        </UiEmpty>
      </div>
    </div>

    <!-- 생성 모달 -->
    <DocDatasetCreateModal
      :is-open="isCreateModalOpen"
      :mode="modalMode"
      :initial-form-data="editFormData"
      @close="isCreateModalOpen = false"
      @save="onSaveCreate"
    />
    <!-- 테스트 모달 -->
    <DocDatasetTestModal
      :dataset-id="testDatasetId"
      @close="isTestModalOpen = false"
    />
    <!-- 변경 이력 모달 -->
    <DocDatasetHistoryModal
      :is-open="isHistoryModalOpen"
      :dataset-id="historyDatasetId"
      @close="isHistoryModalOpen = false"
    />
    <!-- 삭제 확인 모달 -->
    <UiDialogModal
      :is-open="isDeleteModalOpen"
      title="데이터셋 삭제"
      :message="'이 데이터셋을 삭제하시겠습니까?\n벡터 인덱스가 함께 삭제됩니다.'"
      confirm-text="삭제"
      @close="isDeleteModalOpen = false"
      @confirm="doDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { UiBadge, UiButton, UiEmpty, UiIcon, UiLoading, UiToggle } from '@leechanyong/ispark-ui'
import ComListFilterPanel, { type ComFilterGroup } from '~/components/common/ComListFilterPanel.vue'
import DocDatasetListHeader from '~/components/doc-dataset/DocDatasetListHeader.vue'
import DocDatasetCreateModal from '~/components/doc-dataset/DocDatasetCreateModal.vue'
import { usePermission } from '~/composables/com/usePermission'
import { useDocDatasetStore } from '~/composables/doc-dataset/useDocDatasetStore'
import { CHUNK_PROFILE_MENU_PATH } from '~/types/chunk-profile'
import { CHUNK_MODE } from '~/types/doc-dataset'
import type { DocDataset } from '~/types/doc-dataset'

const {
  isLoading,
  isDeleteModalOpen,
  isTestModalOpen,
  isHistoryModalOpen,
  testDatasetId,
  historyDatasetId,
  openCreateModal,
  isCreateModalOpen,
  modalMode,
  editFormData,
  datasetList,
  summary,
  buildProgressMap,
  buildMessageMap,
  handleSelectAll,
  handleCloseAllBuildStreams,
  onSaveCreate,
  onDelete,
  doDelete,
  handleToggleActiveDocDataset,
  onEdit,
  onStopBuild,
  onHistory,
  onTest,
} = useDocDatasetStore()

onMounted(async () => {
  await handleSelectAll()
  isLoading.value = false
})

onBeforeUnmount(() => {
  handleCloseAllBuildStreams()
})

// 청킹 프로파일 메뉴 조회 권한이 있을 때만 정책 링크 노출
const { canRead } = usePermission()
const canReadChunkProfile = computed(() => canRead(CHUNK_PROFILE_MENU_PATH))

// ── 구축 상태 (TB_DS.DATASET_BUILD_STATUS_CD) ──
// 002 구축중(구축 시작 직후 프론트에서 'BUILDING' 으로 바꿈) / 003 구축 완료 / 005 재구축 필요
// 그 외(001, 빈 값)는 미구축 — 구축 실패·중지 시에도 001 로 돌아간다
const STATUS = {
  BUILDING: '002',
  DONE: '003',
  REBUILD: '005',
  NONE: '001',
} as const
type StatusKey = (typeof STATUS)[keyof typeof STATUS]

const STATUS_META: Record<StatusKey, { label: string; variant: 'success' | 'info' | 'warning' | 'default' }> = {
  [STATUS.BUILDING]: { label: '구축중', variant: 'info' },
  [STATUS.DONE]: { label: '구축 완료', variant: 'success' },
  [STATUS.REBUILD]: { label: '재구축 필요', variant: 'warning' },
  [STATUS.NONE]: { label: '미구축', variant: 'default' },
}

const toStatusKey = (dataset: DocDataset): StatusKey => {
  const cd = dataset.datasetBuildStatusCd
  if (cd === 'BUILDING' || cd === STATUS.BUILDING) return STATUS.BUILDING
  if (cd === STATUS.DONE) return STATUS.DONE
  if (cd === STATUS.REBUILD) return STATUS.REBUILD
  return STATUS.NONE
}

// 청크 수·검색 품질은 구축 결과가 있을 때(완료·재구축 필요)만 의미가 있다
const isBuilt = (dataset: DocDataset) => {
  const key = toStatusKey(dataset)
  return key === STATUS.DONE || key === STATUS.REBUILD
}

// 켜기는 구축 완료만 가능, 이미 켜져 있으면 끄기는 항상 가능 (handleToggleActiveDocDataset 규칙과 같음)
const canToggle = (dataset: DocDataset) => dataset.useYn === 'Y' || toStatusKey(dataset) === STATUS.DONE

// 백엔드는 null 을 "" 로 보내므로 LLM 일 때만 LLM 청킹, 나머지는 문서별 프로파일
const isLlmChunk = (dataset: DocDataset) => dataset.chunkModeCd === CHUNK_MODE.LLM

const subText = (dataset: DocDataset) => [dataset.version, dataset.description].filter(Boolean).join(' · ') || '-'

const progressOf = (datasetId: string) => {
  const progress = Number(buildProgressMap.value[datasetId])
  if (!Number.isFinite(progress)) return 0
  return Math.min(100, Math.max(0, progress))
}

const activeCount = computed(() => datasetList.value.filter((d) => d.useYn === 'Y').length)

// ── 좌측 필터 (구축 상태 · 사용 여부 · 청킹 방식) ── '' = 전체
const filters = ref<Record<string, string>>({ status: '', useYn: '', chunkMode: '' })

const toChunkKey = (dataset: DocDataset) => (isLlmChunk(dataset) ? CHUNK_MODE.LLM : CHUNK_MODE.PROFILE)

const filterGroups = computed<ComFilterGroup[]>(() => {
  const list = datasetList.value
  const countBy = (fn: (d: DocDataset) => boolean) => list.filter(fn).length
  return [
    {
      key: 'status',
      label: '구축 상태',
      items: [STATUS.DONE, STATUS.BUILDING, STATUS.REBUILD, STATUS.NONE].map((key) => ({
        value: key,
        label: STATUS_META[key].label,
        count: countBy((d) => toStatusKey(d) === key),
      })),
    },
    {
      key: 'useYn',
      label: '상태',
      items: [
        { value: 'Y', label: '사용 중', count: activeCount.value },
        { value: 'N', label: '미사용', count: list.length - activeCount.value },
      ],
    },
    {
      key: 'chunkMode',
      label: '청킹 방식',
      items: [
        {
          value: CHUNK_MODE.PROFILE,
          label: '문서별 프로파일',
          count: countBy((d) => toChunkKey(d) === CHUNK_MODE.PROFILE),
        },
        { value: CHUNK_MODE.LLM, label: 'LLM 청킹', count: countBy((d) => toChunkKey(d) === CHUNK_MODE.LLM) },
      ],
    },
  ]
})

const viewList = computed(() =>
  datasetList.value.filter((d) => {
    if (filters.value.status && toStatusKey(d) !== filters.value.status) return false
    if (filters.value.useYn === 'Y' && d.useYn !== 'Y') return false
    if (filters.value.useYn === 'N' && d.useYn === 'Y') return false
    if (filters.value.chunkMode && toChunkKey(d) !== filters.value.chunkMode) return false
    return true
  }),
)
</script>
