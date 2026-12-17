<template>
  <div class="com-card-page wide-center">
    <!-- 헤더 -->
    <LlmListHeader
      :active-count="activeCount"
      :total-count="llmList.length"
      @add="openAddLlm"
    />

    <!-- 로딩 -->
    <UiLoading
      v-if="isLoading"
      overlay
      text="모델 목록을 불러오는 중..."
    />

    <!-- 좌측 필터 + 모델 테이블 (드래그 정렬) -->
    <div
      v-else
      class="com-list-layout"
    >
      <ComListFilterPanel
        v-model="filters"
        :groups="filterGroups"
        :total-count="llmList.length"
        :hint="
          isFiltered
            ? '필터를 걸면 순서를 바꿀 수 없습니다. 전체에서 행을 끌어 바꿔 주세요.'
            : '순서는 채팅 모델 선택 목록의 노출 순서입니다. 행을 끌어 바꿉니다.'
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
            <col style="width: 130px" />
            <col style="width: 120px" />
            <col style="width: 110px" />
            <col style="width: 110px" />
            <col style="width: 100px" />
            <col style="width: 72px" />
            <col style="width: 180px" />
          </colgroup>
          <thead>
            <tr>
              <th>순서</th>
              <th>모델</th>
              <th>Provider</th>
              <th>버전</th>
              <th class="is-num">입력 /1M</th>
              <th class="is-num">출력 /1M</th>
              <th class="is-num">일일 제한</th>
              <th class="is-center">사용</th>
              <th />
            </tr>
          </thead>
          <draggable
            :model-value="viewList"
            tag="tbody"
            handle=".com-table-drag"
            item-key="modelId"
            animation="200"
            :disabled="isFiltered"
            @update:model-value="onReorder"
            @start="onLlmDragStart"
            @end="onDragEnd"
          >
            <template #item="{ element }">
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
                    {{ element.sortOrder }}
                  </span>
                </td>
                <td>
                  <p class="com-table-name">{{ element.modelName }}</p>
                </td>
                <td>{{ element.providerName || '-' }}</td>
                <td :class="{ 'is-muted': !element.version }">{{ element.version || '-' }}</td>
                <td class="is-num">${{ element.inputCost }}</td>
                <td class="is-num">${{ element.outputCost }}</td>
                <td class="is-num">{{ formatDailyLimit(element.dayReqLmt) }}</td>
                <td
                  class="com-table-ctrl is-center"
                  @click.stop
                >
                  <UiToggle
                    :model-value="element.useYn === 'Y'"
                    :aria-label="`${element.modelName} 사용`"
                    @update:model-value="onToggleActive(element)"
                  />
                </td>
                <td
                  class="com-table-ctrl"
                  @click.stop
                >
                  <div class="com-table-actions">
                    <UiButton
                      variant="outline"
                      size="xs"
                      @click="onClickTest(element)"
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
                      variant="danger-line"
                      size="xs"
                      @click="onDeleteLlm(element)"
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
          :title="llmList.length ? '조건에 맞는 모델이 없습니다.' : '등록된 모델이 없습니다.'"
        />
      </div>
    </div>

    <!-- 설정 슬라이드 모달 -->
    <LlmSettingModal
      :is-open="isSettingOpen"
      :model="selectedModel"
      @close="isSettingOpen = false"
      @save="onSaveSetting"
    />

    <!-- 모델 테스트 모달 -->
    <LlmTestModal
      :is-open="isTestOpen"
      :model="selectedModelForTest"
      @close="isTestOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiEmpty, UiIcon, UiLoading, UiToggle } from '@leechanyong/ispark-ui'
import draggable from 'vuedraggable'
import ComListFilterPanel, { type ComFilterGroup } from '~/components/common/ComListFilterPanel.vue'
import { useLlmStore } from '~/composables/llm/useLlmStore'
import type { LlmModel } from '~/types/llm'

const {
  llmList,
  isSettingOpen,
  handleSelectLlmList,
  handleSaveLlm,
  handleDeleteLlm,
  handleUpdateLlmOrder,
  handleToggleActive,
  onLlmDragStart,
} = useLlmStore()

const isLoading = ref(true)

onMounted(async () => {
  await handleSelectLlmList()
  isLoading.value = false
})

const activeCount = computed(() => llmList.value.filter((m) => m.useYn === 'Y').length)

// ── 좌측 필터 (Provider · 사용 여부) ── '' = 전체
const filters = ref<Record<string, string>>({ provider: '', useYn: '' })

const filterGroups = computed<ComFilterGroup[]>(() => {
  const providerCounts = new Map<string, number>()
  llmList.value.forEach((m) => {
    const name = m.providerName || '-'
    providerCounts.set(name, (providerCounts.get(name) ?? 0) + 1)
  })
  return [
    {
      key: 'provider',
      label: 'Provider',
      items: [...providerCounts].map(([name, count]) => ({ value: name, label: name, count })),
    },
    {
      key: 'useYn',
      label: '상태',
      items: [
        { value: 'Y', label: '사용 중', count: activeCount.value },
        { value: 'N', label: '미사용', count: llmList.value.length - activeCount.value },
      ],
    },
  ]
})

const isFiltered = computed(() => Boolean(filters.value.provider || filters.value.useYn))

const viewList = computed(() =>
  llmList.value.filter((m) => {
    if (filters.value.provider && (m.providerName || '-') !== filters.value.provider) return false
    if (filters.value.useYn === 'Y' && m.useYn !== 'Y') return false
    if (filters.value.useYn === 'N' && m.useYn === 'Y') return false
    return true
  }),
)

// 드래그 결과 반영 — 필터 중에는 draggable이 disabled라 전체 목록일 때만 들어온다
const onReorder = (list: LlmModel[]) => {
  if (!isFiltered.value) llmList.value = list
}

const formatDailyLimit = (val: number | null | undefined) =>
  val != null && typeof val === 'number' ? val.toLocaleString() : '-'

const selectedModel = ref<LlmModel | null>(null)
const isTestOpen = ref(false)
const selectedModelForTest = ref<LlmModel | null>(null)

const openAddLlm = () => {
  selectedModel.value = null
  isSettingOpen.value = true
}

const onClickSetting = (model: LlmModel) => {
  selectedModel.value = model
  isSettingOpen.value = true
}

const onClickTest = (model: LlmModel) => {
  selectedModelForTest.value = model
  isTestOpen.value = true
}

const onSaveSetting = async (form: Partial<LlmModel>) => {
  const model = selectedModel.value
  const sortOrder = model?.sortOrder ?? Math.max(0, ...llmList.value.map((m) => m.sortOrder ?? 0)) + 1
  await handleSaveLlm({ ...form, sortOrder }, model?.modelId)
}

const onDeleteLlm = async (model: LlmModel) => {
  await handleDeleteLlm(model.modelId)
}

const onToggleActive = async (model: LlmModel) => {
  await handleToggleActive({ ...model, useYn: model.useYn === 'Y' ? 'N' : 'Y' })
}

const onDragEnd = async () => {
  const orderData = llmList.value.map((item, index) => ({ modelId: item.modelId, sortOrder: index + 1 }))
  await handleUpdateLlmOrder(orderData)
}
</script>
