<template>
  <div class="notice-index idea-index wide-center">
    <!-- 헤더 -->
    <div class="notice-header flex justify-between items-center">
      <p class="notice-description">아이디어를 등록하고 처리 현황을 확인할 수 있습니다.</p>
      <div class="right-grp flex items-center">
        <p class="total">
          총 <strong>{{ totalIdeaCount }}건</strong>
        </p>
        <div class="notice-input-grp shrink-0 grow-1 max-w-280">
          <UiInput
            v-model="searchInput"
            type="search"
            size="sm"
            placeholder="제목, 작성자, 에이전트명 검색"
            @search="onSearchIdea"
            @enter="onSearchIdea"
          />
        </div>
        <div class="notice-select-grp shrink-0 grow-1 max-w-140">
          <UiSelect
            v-model="searchTypeCd"
            :options="ideaTypeFilterOptions"
            placeholder="전체 구분"
            size="sm"
            @update:model-value="onFilterChange"
          />
        </div>
        <div class="notice-btn-grp flex items-center shrink-0">
          <UiButton
            variant="primary"
            size="sm"
            @click="onRegisterIdea"
          >
            <template #icon-left>
              <UiIcon
                name="plus"
                size="16"
              />
            </template>
            등록
          </UiButton>
          <UiButton
            variant="outline"
            size="sm"
            @click="handleRefreshIdea"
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
        <!-- 빈 상태 -->
        <UiEmpty
          v-if="totalIdeaCount === 0"
          class="idea-empty"
          icon="icon-search"
          :title="searchKeyword || searchTypeCd !== 'ALL' ? '검색 결과가 없습니다.' : '등록된 아이디어가 없습니다.'"
        />

        <!-- 테이블 -->
        <div
          v-else
          class="notice-table-stack"
        >
          <div class="notice-table-wrap">
            <UiTable
              :columns="ideaColumns"
              :data="ideaList"
              sticky-header
            >
              <template #cell-title="{ row }">
                <div class="idea-title-actions">
                  <button
                    type="button"
                    class="notice-title-btn idea-title-link"
                    @click.stop="onOpenIdeaDetail(row as IdeaListItem)"
                  >
                    <span class="notice-title-text">{{ row.title }}</span>
                  </button>
                  <button
                    v-if="row.commentCnt > 0"
                    type="button"
                    class="notice-title-btn idea-comment-link idea-comment-count"
                    :aria-label="`${row.title} 댓글 ${row.commentCnt}개 보기`"
                    @click.stop="onOpenIdeaDetail(row as IdeaListItem, true)"
                  >
                    [{{ row.commentCnt }}]
                  </button>
                </div>
              </template>
            </UiTable>
          </div>

          <div class="notice-pagination-stack">
            <UiPagination
              v-if="ideaTotalPages > 1"
              v-model="currentPage"
              :total-count="totalIdeaCount"
              :page-size="ideaPageSize"
              align="center"
              class="notice-pagination"
            />
          </div>
        </div>
      </div>
    </div>

    <IdeaDetailPanel
      :is-open="isIdeaDetailPanelOpen"
      :idea="selectedIdea"
      :jump-to-comments="jumpToIdeaComments"
      :target-comment-id="targetCommentId"
      :is-mine="selectedIdea ? isMyIdea(selectedIdea) : false"
      :has-prev="hasPrevIdea"
      :has-next="hasNextIdea"
      @move="onMoveIdeaDetail"
      @like="toggleIdeaLike"
      @comment-count="updateIdeaCommentCount"
      @edit="onEditIdea"
      @delete="handleDeleteIdea"
      @close="onCloseIdeaDetailPanel"
    />
    <IdeaFormPanel
      :is-open="isIdeaFormPanelOpen"
      :form-data="ideaForm"
      :type-options="ideaTypeOptions"
      :agent-options="ideaAgentOptions"
      :is-agent-type="isAgentType"
      :panel-action-label="panelActionLabel"
      @update-form-data="(payload) => (ideaForm = payload)"
      @save="handleSaveIdea"
      @close="onCloseIdeaForm"
    />
  </div>
</template>

<script setup lang="ts">
import { UiInput, UiSelect, UiButton, UiIcon, UiTable, UiPagination, UiEmpty } from '@leechanyong/ispark-ui'
import { useIdeaStore } from '~/composables/idea/useIdeaStore'
import { ideaColumns } from '~/types/idea'
import type { IdeaListItem } from '~/types/idea'

const {
  ideaTypeFilterOptions,
  ideaTypeOptions,
  ideaAgentOptions,
  isAgentType,
  ideaPageSize,
  searchInput,
  searchKeyword,
  searchTypeCd,
  currentPage,
  ideaList,
  totalIdeaCount,
  ideaTotalPages,
  isIdeaDetailPanelOpen,
  isIdeaFormPanelOpen,
  ideaForm,
  selectedIdea,
  jumpToIdeaComments,
  panelActionLabel,
  isMyIdea,
  handleSelectIdeaCodeList,
  handleSelectIdeaList,
  onSearchIdea,
  onFilterChange,
  handleRefreshIdea,
  onOpenIdeaDetail,
  onCloseIdeaDetail,
  hasPrevIdea,
  hasNextIdea,
  onMoveIdea,
  onRegisterIdea,
  onEditIdea,
  onCloseIdeaForm,
  handleSaveIdea,
  handleDeleteIdea,
  toggleIdeaLike,
  updateIdeaCommentCount,
} = useIdeaStore()

const route = useRoute()
const router = useRouter()
const targetCommentId = ref<string>()

// 알림으로 연 댓글 위치는 그 글에서만 쓰고, 다른 글로 옮기거나 닫으면 지운다
const onMoveIdeaDetail = (step: -1 | 1) => {
  targetCommentId.value = undefined
  onMoveIdea(step)
}

const onCloseIdeaDetailPanel = () => {
  targetCommentId.value = undefined
  onCloseIdeaDetail()
}

const openIdeaByRefId = async () => {
  const { refId, commentId, ...query } = route.query
  if (typeof refId !== 'string' || !refId) return
  await router.replace({ query })
  await onOpenIdeaDetail({ ideaId: refId }, !commentId)
  targetCommentId.value = selectedIdea.value?.ideaId === refId && typeof commentId === 'string' ? commentId : undefined
}

watch(() => route.query.refId, openIdeaByRefId)

onMounted(async () => {
  await handleSelectIdeaCodeList()
  await handleSelectIdeaList()
  await openIdeaByRefId()
})

// 페이지 이동
watch(currentPage, () => {
  handleSelectIdeaList()
})
</script>
