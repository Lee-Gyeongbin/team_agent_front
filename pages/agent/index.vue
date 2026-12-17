<template>
  <div class="com-card-page wide-center">
    <!-- 헤더 -->
    <AgentListHeader
      :active-count="activeCount"
      :total-count="agentList.length"
      @add="openAddAgent"
    />

    <!-- 로딩 -->
    <UiLoading
      v-if="isLoading"
      overlay
      text="에이전트를 불러오는 중..."
    />

    <!-- 좌측 필터 + 에이전트 테이블 (드래그 정렬) -->
    <div
      v-else
      class="com-list-layout"
    >
      <ComListFilterPanel
        v-model="filters"
        :groups="filterGroups"
        :total-count="agentList.length"
        :hint="
          isFiltered
            ? '필터를 걸면 순서를 바꿀 수 없습니다. 전체에서 행을 끌어 바꿔 주세요.'
            : '순서는 챗봇 에이전트 목록의 노출 순서입니다. 행을 끌어 바꿉니다.'
        "
      />

      <div class="com-table-wrap">
        <table
          v-if="viewList.length"
          class="com-table"
        >
          <colgroup>
            <col style="width: 72px" />
            <col />
            <col style="width: 200px" />
            <col style="width: 130px" />
            <col style="width: 170px" />
            <col style="width: 72px" />
            <col style="width: 100px" />
          </colgroup>
          <thead>
            <tr>
              <th>순서</th>
              <th>에이전트</th>
              <th>유형</th>
              <th>연결 데이터</th>
              <th>최종 수정</th>
              <th class="is-center">사용</th>
              <th />
            </tr>
          </thead>
          <draggable
            :model-value="viewList"
            tag="tbody"
            handle=".com-table-drag"
            item-key="agentId"
            animation="200"
            :disabled="isFiltered"
            @update:model-value="onReorder"
            @start="onAgentDragStart"
            @end="onDragEnd"
          >
            <template #item="{ element, index }">
              <tr
                class="com-table-row"
                :class="{ 'is-off': element.useYn !== 'Y' }"
                @click="onClickSetting(element)"
              >
                <td
                  class="com-table-ctrl"
                  @click.stop
                >
                  <span
                    class="com-table-drag"
                    :class="{ 'is-disabled': isFiltered }"
                  >
                    <UiIcon
                      v-if="!isFiltered"
                      name="grip-vertical"
                      size="16"
                    />
                    {{ element.sortOrd || index + 1 }}
                  </span>
                </td>
                <td>
                  <p class="com-table-name">{{ element.agentNm }}</p>
                  <p
                    v-if="element.description"
                    class="com-table-sub"
                  >
                    {{ element.description }}
                  </p>
                </td>
                <td>{{ element.svcTyNm || '-' }}</td>
                <td :class="{ 'is-muted': !connLabel(element) }">{{ connLabel(element) || '-' }}</td>
                <td class="is-muted">{{ element.lastMdfDt || '-' }}</td>
                <td
                  class="com-table-ctrl is-center"
                  @click.stop
                >
                  <UiToggle
                    :model-value="element.useYn === 'Y'"
                    :aria-label="`${element.agentNm} 사용`"
                    @update:model-value="onToggleActive(element)"
                  />
                </td>
                <td
                  class="com-table-ctrl"
                  @click.stop
                >
                  <div class="com-table-actions">
                    <UiButton
                      variant="danger-line"
                      size="xs"
                      @click="doDeleteAgent(element)"
                    >
                      <template #icon-left>
                        <UiIcon
                          name="trash-2"
                          size="14"
                        />
                      </template>
                      삭제
                    </UiButton>
                  </div>
                </td>
              </tr>
            </template>
          </draggable>
        </table>
        <UiEmpty
          v-else
          class="com-table-empty"
          icon="icon-search"
          :title="agentList.length ? '조건에 맞는 에이전트가 없습니다.' : '등록된 에이전트가 없습니다.'"
        />
      </div>
    </div>
    <!-- 설정 슬라이드 모달 -->
    <AgentSettingModal
      :is-open="isSettingOpen"
      :agent="selectedAgent"
      @close="isSettingOpen = false"
      @save="onSaveSetting"
    />
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiEmpty, UiIcon, UiLoading, UiToggle } from '@leechanyong/ispark-ui'
import draggable from 'vuedraggable'
import ComListFilterPanel, { type ComFilterGroup } from '~/components/common/ComListFilterPanel.vue'
import { useAgentStore } from '~/composables/agent/useAgentStore'
import { CHAT_THEMES } from '~/utils/chat/chatThemeUtil'
import type { Agent } from '~/types/agent'

const {
  agentList,
  isSettingOpen,
  selectedAgent,
  handleSelectAgentList,
  handleFetchModelOptions,
  handleFetchAgentDetail,
  handleSaveAgent,
  handleDeleteAgent,
  onAgentDragStart,
  handleUpdateAgentOrder,
  handleToggleAgent,
  handleFetchThemeOptions,
} = useAgentStore()

const isLoading = ref(true)

onMounted(async () => {
  await handleSelectAgentList()
  await handleFetchModelOptions()
  await handleFetchThemeOptions()
  isLoading.value = false
})

const activeCount = computed(() => agentList.value.filter((a) => a.useYn === 'Y').length)

// ── 좌측 필터 (테마 · 사용 여부) ── '' = 전체
// 테마 = CNCPT_TY (챗봇 홈의 워크/지식관리/라이프 탭과 같은 분류)
const THEME_ORDER = ['WORK', 'KM', 'LIFE']
const NO_THEME = '-' // 테마 미지정
const toThemeKey = (agent: Agent) => (THEME_ORDER.includes(agent.cncptTy) ? agent.cncptTy : NO_THEME)

const filters = ref<Record<string, string>>({ cncptTy: '', useYn: '' })

const filterGroups = computed<ComFilterGroup[]>(() => {
  const countOf = (key: string) => agentList.value.filter((a) => toThemeKey(a) === key).length
  const themeItems = THEME_ORDER.map((key) => ({
    value: key,
    label: CHAT_THEMES.find((t) => t.key === key)?.label ?? key,
    count: countOf(key),
  }))
  // 테마가 비어 있는 에이전트가 있으면 '미지정'으로 따로 보여준다
  const noThemeCount = countOf(NO_THEME)
  if (noThemeCount) themeItems.push({ value: NO_THEME, label: '미지정', count: noThemeCount })
  return [
    {
      key: 'cncptTy',
      label: '테마',
      items: themeItems,
    },
    {
      key: 'useYn',
      label: '상태',
      items: [
        { value: 'Y', label: '사용 중', count: activeCount.value },
        { value: 'N', label: '미사용', count: agentList.value.length - activeCount.value },
      ],
    },
  ]
})

const isFiltered = computed(() => Boolean(filters.value.cncptTy || filters.value.useYn))

const viewList = computed(() =>
  agentList.value.filter((a) => {
    if (filters.value.cncptTy && toThemeKey(a) !== filters.value.cncptTy) return false
    if (filters.value.useYn === 'Y' && a.useYn !== 'Y') return false
    if (filters.value.useYn === 'N' && a.useYn === 'Y') return false
    return true
  }),
)

// 드래그 결과 반영 — 필터 중에는 draggable이 disabled라 전체 목록일 때만 들어온다
const onReorder = (list: Agent[]) => {
  if (!isFiltered.value) agentList.value = list
}

// 연결 데이터: RAG(M) → 데이터셋, Text-to-SQL(S) → 데이터마트, 그 외 없음
const connLabel = (agent: Agent) => {
  if (agent.svcTy === 'M') return `데이터셋 ${agent.connCount ?? 0}개`
  if (agent.svcTy === 'S') return `데이터마트 ${agent.connCount ?? 0}개`
  return ''
}

/** 에이전트 추가 */
const openAddAgent = async () => {
  selectedAgent.value = null
  isSettingOpen.value = true
}

const onClickSetting = async (agent: Agent) => {
  await handleFetchAgentDetail(agent)
}

// 설정 저장
const onSaveSetting = async (form: Partial<Agent>) => {
  await handleSaveAgent({
    agentId: selectedAgent.value?.agentId,
    sortOrd: selectedAgent.value?.sortOrd,
    ...form,
  })
}

const doDeleteAgent = async (agent: Agent) => {
  await handleDeleteAgent(agent)
}

const onToggleActive = async (agent: Agent) => {
  await handleToggleAgent(agent.agentId, agent.useYn === 'Y' ? 'N' : 'Y')
}

const onDragEnd = async () => {
  const orderData = agentList.value.map((item, index) => ({ agentId: item.agentId, sortOrd: index + 1 }))
  await handleUpdateAgentOrder(orderData)
}
</script>
