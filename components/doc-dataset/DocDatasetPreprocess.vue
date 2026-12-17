<template>
  <div
    class="com-setting-section"
    :class="{ 'is-collapsed': isCollapsed }"
    style="--label-width: 120px"
  >
    <div
      class="com-setting-section-header"
      @click="toggleCollapse"
    >
      <span class="com-setting-section-title">전처리 옵션 설정</span>
      <span class="com-setting-section-arrow">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
        >
          <path
            d="M4 10l4-4 4 4"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
    </div>

    <div class="com-setting-section-body">
      <!-- 청킹 방식 — 문서별 프로파일(기본) / LLM 청킹(준비 중) -->
      <div class="doc-dataset-subsection">
        <div class="doc-dataset-subsection-header">
          <span class="doc-dataset-subsection-title">• 청킹 방식</span>
          <span class="doc-dataset-subsection-desc"> 문서를 검색 단위로 나누는 방식을 고릅니다. </span>
        </div>

        <div class="doc-dataset-chunk-mode-grp">
          <!-- 문서별 프로파일 청킹 -->
          <div
            class="doc-dataset-chunk-mode"
            :class="{ 'is-active': modelValue.chunkMode === CHUNK_MODE.PROFILE }"
          >
            <UiRadio
              :model-value="modelValue.chunkMode"
              :value="CHUNK_MODE.PROFILE"
              name="doc-dataset-chunk-mode"
              @update:model-value="onChunkModeChange"
            >
              <span class="doc-dataset-chunk-mode-title">문서별 프로파일 청킹</span>
              <UiBadge
                variant="success"
                size="sm"
              >
                기본
              </UiBadge>
            </UiRadio>
            <p class="doc-dataset-chunk-mode-desc">
              문서 구조(제목·표)를 기준으로 자르고, 크기는 문서 유형별 프로파일을 따릅니다. 추가 비용 없음.
            </p>

            <!-- 선택 문서의 프로파일 분포 -->
            <div
              v-if="modelValue.chunkMode === CHUNK_MODE.PROFILE"
              class="doc-dataset-chunk-info"
            >
              <div
                v-if="profDist && profDist.length > 0"
                class="doc-dataset-chunk-dist"
              >
                <span
                  v-for="dist in profDist"
                  :key="dist.profId || 'none'"
                  class="doc-dataset-chunk-dist-tag"
                  :class="{ 'is-unassigned': !dist.profId }"
                >
                  <template v-if="dist.profId">
                    <ChunkProfileBadge
                      :prof-cd="dist.profCd"
                      size="sm"
                    />
                    {{ dist.profNm }} {{ dist.docCnt }}건
                  </template>
                  <template v-else>미배정 {{ dist.docCnt }}건 → 기본 프로파일로 처리</template>
                </span>
              </div>
              <span
                v-else-if="profDist"
                class="doc-dataset-chunk-dist-empty"
              >
                선택한 문서가 없습니다.
              </span>
              <NuxtLink
                v-if="canReadChunkProfile"
                :to="CHUNK_PROFILE_MENU_PATH"
                class="doc-dataset-chunk-link"
              >
                청킹 프로파일 정책 보기 ›
              </NuxtLink>
            </div>
          </div>

          <!-- LLM 청킹 — RAG 구현 전까지 선택 불가 -->
          <UiTooltip
            :content="LLM_CHUNK_ENABLED ? '' : 'LLM 청킹은 준비 중입니다.'"
            side="top"
          >
            <div
              class="doc-dataset-chunk-mode"
              :class="{
                'is-active': modelValue.chunkMode === CHUNK_MODE.LLM,
                'is-disabled': !LLM_CHUNK_ENABLED,
              }"
            >
              <UiRadio
                :model-value="modelValue.chunkMode"
                :value="CHUNK_MODE.LLM"
                name="doc-dataset-chunk-mode"
                :disabled="!LLM_CHUNK_ENABLED"
                @update:model-value="onChunkModeChange"
              >
                <span class="doc-dataset-chunk-mode-title">LLM 청킹</span>
                <UiBadge
                  v-if="!LLM_CHUNK_ENABLED"
                  variant="default"
                  size="sm"
                >
                  준비 중
                </UiBadge>
              </UiRadio>
              <p class="doc-dataset-chunk-mode-desc">
                LLM 이 내용 흐름을 보고 묶을 범위를 정합니다. 본문은 바꾸지 않습니다. 문서 길이에 비례해 시간·비용이
                듭니다.
              </p>
            </div>
          </UiTooltip>
        </div>

        <!-- 수정 시: 저장 후 전체 재구축 — 청킹 방식이 바뀌면 강제로 켜고 끌 수 없다 -->
        <div
          v-if="mode === 'edit'"
          class="doc-dataset-chunk-rebuild"
        >
          <UiCheckbox
            :model-value="modelValue.forceRebuild || isChunkModeChanged"
            :disabled="isChunkModeChanged"
            label="저장 후 전체 재구축"
            @update:model-value="onUpdate('forceRebuild', $event)"
          />
          <span class="doc-dataset-subsection-desc">
            {{
              isChunkModeChanged
                ? '청킹 방식이 바뀌어 모든 문서를 새 방식으로 다시 구축합니다.'
                : '모든 문서를 현재 청킹 방식으로 다시 잘라 구축합니다.'
            }}
          </span>
        </div>
      </div>

      <!-- 텍스트 전처리 옵션 -->
      <div class="doc-dataset-subsection">
        <div class="doc-dataset-subsection-header">
          <span class="doc-dataset-subsection-title">• 텍스트 전처리 옵션</span>
          <span class="doc-dataset-subsection-desc">노이즈 제거 및 일관된 표현으로 임베딩 품질을 높입니다.</span>
        </div>

        <!-- 체크박스 그리드 -->
        <div class="com-setting-field-row">
          <label class="com-setting-label">옵션</label>
          <div class="doc-dataset-checkbox-grid">
            <UiCheckbox
              :model-value="modelValue.useLowercasing"
              label="소문자 변환 (Lowercasing)"
              @update:model-value="onUpdate('useLowercasing', $event)"
            />
            <UiCheckbox
              :model-value="modelValue.useWhitespaceNorm"
              label="공백 정규화 (중복 공백/개행 제거)"
              @update:model-value="onUpdate('useWhitespaceNorm', $event)"
            />
            <UiCheckbox
              :model-value="modelValue.useSpecialCharRemoval"
              label="특수문자/이모지 제거"
              @update:model-value="onUpdate('useSpecialCharRemoval', $event)"
            />
            <UiCheckbox
              :model-value="modelValue.useSingleCellText"
              label="단일 셀 테이블 텍스트화"
              @update:model-value="onUpdate('useSingleCellText', $event)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiBadge, UiRadio, UiTooltip } from '@leechanyong/ispark-ui'
import { toRaw } from 'vue'
import ChunkProfileBadge from '~/components/chunk-profile/ChunkProfileBadge.vue'
import { usePermission } from '~/composables/com/usePermission'
import { CHUNK_PROFILE_MENU_PATH } from '~/types/chunk-profile'
import type { ChunkProfileDist } from '~/types/chunk-profile'
import { CHUNK_MODE, LLM_CHUNK_ENABLED } from '~/types/doc-dataset'
import type { ChunkMode, DocDatasetForm } from '~/types/doc-dataset'

interface Props {
  modelValue: DocDatasetForm
  collapsed?: boolean
  mode?: 'create' | 'edit'
  /** 선택 문서의 프로파일 분포 — null = 아직 조회 안 함 */
  profDist?: ChunkProfileDist[] | null
  /** 수정 모달을 열 때의 청킹 방식 — 이 값과 달라지면 전체 재구축 강제 */
  initialChunkMode?: ChunkMode
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: true,
  mode: 'create',
  profDist: null,
  initialChunkMode: CHUNK_MODE.PROFILE,
})

const emit = defineEmits<{
  'update:modelValue': [value: DocDatasetForm]
  'update:collapsed': [value: boolean]
}>()

const { canRead } = usePermission()
// 청킹 프로파일 메뉴 조회 권한이 있을 때만 정책 링크 노출
const canReadChunkProfile = computed(() => canRead(CHUNK_PROFILE_MENU_PATH))

const isCollapsed = ref(props.collapsed)

watch(
  () => props.collapsed,
  (v) => {
    isCollapsed.value = v
  },
)

const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value
  emit('update:collapsed', isCollapsed.value)
}

const onUpdate = (key: keyof DocDatasetForm, value: string | number | boolean) => {
  emit('update:modelValue', { ...toRaw(props.modelValue), [key]: value } as DocDatasetForm)
}

// 수정 모드에서 청킹 방식이 처음 값과 달라졌는지
const isChunkModeChanged = computed(
  () => props.mode === 'edit' && props.modelValue.chunkMode !== props.initialChunkMode,
)

const onChunkModeChange = (value: string | number | boolean) => {
  // 준비 중인 LLM 청킹은 선택하지 않는다 (radio disabled 와 이중 방어)
  if (value === CHUNK_MODE.LLM && !LLM_CHUNK_ENABLED) return
  onUpdate('chunkMode', value)
}
</script>
