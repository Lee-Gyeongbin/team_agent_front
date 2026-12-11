<template>
  <!-- 홈 전용 T2S 질의 가이드 — 입력창 카드 윗부분 (리뉴얼 목업). 채팅 화면은 DataQuestionGuide 그대로 사용 -->
  <div
    v-if="isDataQuestionActive"
    class="chat-home-qguide"
    :class="{ 'is-collapsed': !isOpen }"
  >
    <div
      class="chat-home-qguide-head"
      role="button"
      tabindex="0"
      :aria-expanded="isOpen"
      :aria-label="isOpen ? '질의 가이드 접기' : '질의 가이드 펼치기'"
      @click="onToggleGuide"
      @keydown.enter.prevent="onToggleGuide"
      @keydown.space.prevent="onToggleGuide"
    >
      <span class="chat-home-qguide-title">
        <UiIcon
          name="sparkles"
          size="16"
        />
        질의 가이드
      </span>
      <span
        class="chat-home-qguide-sub"
        :class="{ 'is-ok': isRequiredAllMet }"
      >
        {{ showDiagnosis ? summaryLabel : `필수 ${requiredFormulaCount}개 중 ${requiredMetCount}개 충족` }}
      </span>
      <span
        class="chat-home-qguide-prog"
        :class="{ 'is-ok': isRequiredAllMet, 'is-warn': requiredMissingCount > 0 }"
      >
        <template v-if="isRequiredAllMet">
          <UiIcon
            name="check"
            size="13"
          />
          필수 충족
        </template>
        <template v-else>
          필수 미충족 <span class="n">{{ requiredMetCount }}/{{ requiredFormulaCount }}</span>
        </template>
      </span>
      <span
        class="chat-home-qguide-toggle"
        aria-hidden="true"
      >
        <UiIcon
          name="chevron-up"
          size="16"
        />
      </span>
    </div>

    <div
      v-if="isOpen"
      class="chat-home-qguide-body"
    >
      <div class="chat-home-qguide-row">
        <template
          v-for="(item, index) in formulaItems"
          :key="item.key"
        >
          <span
            v-if="index > 0"
            class="chat-home-qguide-plus"
            aria-hidden="true"
            >+</span
          >
          <div
            class="chat-home-qguide-cell"
            :class="{ 'is-required': item.required, 'is-met': item.met }"
          >
            <span class="chat-home-qguide-cell-head">
              {{ FORMULA_SHORT_LABELS[item.key] }}
              <em
                class="chat-home-qguide-badge"
                :class="item.met ? 'type-ok' : item.required ? 'type-no' : 'type-opt'"
                >{{ item.met ? '충족' : item.required ? '미충족' : '선택' }}</em
              >
            </span>
            <span class="chat-home-qguide-cell-value">
              <template v-if="item.met">{{ formulaValues[item.key] || '입력됨' }}</template>
              <em v-else>예) {{ FORMULA_EXAMPLE_VALUES[item.key] }}</em>
            </span>
          </div>
        </template>
      </div>
      <div class="chat-home-qguide-ex">
        <span class="chat-home-qguide-ex-label">예시</span>
        <span class="chat-home-qguide-ex-text">
          <template
            v-for="(part, index) in FORMULA_EXAMPLE_PARTS"
            :key="index"
          >
            <b v-if="part.isKey">{{ part.text }}</b>
            <template v-else>{{ part.text }}</template>
          </template>
        </span>
        <button
          type="button"
          class="chat-home-qguide-ex-btn"
          @click="onApplyFormulaExample"
        >
          예시 넣기
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiIcon } from '@leechanyong/ispark-ui'
import { useDataQuestionGuide } from '~/composables/chat/useDataQuestionGate'
import { FORMULA_EXAMPLE_PARTS, FORMULA_EXAMPLE_VALUES, FORMULA_SHORT_LABELS } from '~/utils/chat/dataQuestionRubric'

const {
  isDataQuestionActive,
  isOpen,
  requiredMissingCount,
  showDiagnosis,
  summaryLabel,
  formulaItems,
  formulaValues,
  requiredFormulaCount,
  requiredMetCount,
  onToggleGuide,
  onApplyFormulaExample,
} = useDataQuestionGuide({ themeIconClassNm: '', themeColorHex: '' })

const isRequiredAllMet = computed(
  () => requiredFormulaCount.value > 0 && requiredMetCount.value === requiredFormulaCount.value,
)
</script>
