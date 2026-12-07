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
      <!-- 청킹 — 화면에서 고르지 않는다. 문서마다 청킹 프로파일을 따른다 -->
      <div class="doc-dataset-subsection">
        <div class="doc-dataset-subsection-header">
          <span class="doc-dataset-subsection-title">• 청킹</span>
          <span
            v-if="chunkProfUseYn === 'Y'"
            class="doc-dataset-subsection-desc"
          >
            문서마다 청킹 프로파일을 따릅니다.
          </span>
        </div>

        <!-- 프로파일 방식: 선택 문서의 프로파일 분포 -->
        <div
          v-if="chunkProfUseYn === 'Y'"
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

        <!-- 전환 전 데이터셋: 기존 청킹 설정 (읽기 전용) -->
        <div
          v-else
          class="doc-dataset-chunk-legacy"
        >
          <UiIcon
            name="info"
            size="16"
          />
          <div class="doc-dataset-chunk-legacy-body">
            <strong>기존 청킹 설정 사용 중 — {{ legacyChunkText || '-' }} (읽기 전용)</strong>
            <span> 파일을 추가하면 이 설정으로 잘립니다. 전체 재구축을 하면 문서별 청킹 프로파일로 전환됩니다. </span>
          </div>
        </div>

        <!-- 수정 시: 저장 후 전체 재구축 -->
        <div
          v-if="mode === 'edit'"
          class="doc-dataset-chunk-rebuild"
        >
          <UiCheckbox
            :model-value="modelValue.forceRebuild"
            label="저장 후 전체 재구축"
            @update:model-value="onUpdate('forceRebuild', $event)"
          />
          <span class="doc-dataset-subsection-desc">
            {{
              chunkProfUseYn === 'N'
                ? '모든 문서를 다시 잘라 청킹 프로파일 방식으로 전환합니다.'
                : '바뀐 청킹 프로파일 크기를 모든 문서에 다시 적용합니다.'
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
import { toRaw } from 'vue'
import { UiIcon } from '@leechanyong/ispark-ui'
import ChunkProfileBadge from '~/components/chunk-profile/ChunkProfileBadge.vue'
import { usePermission } from '~/composables/com/usePermission'
import { CHUNK_PROFILE_MENU_PATH } from '~/types/chunk-profile'
import type { ChunkProfileDist } from '~/types/chunk-profile'
import type { DocDatasetForm } from '~/types/doc-dataset'

interface Props {
  modelValue: DocDatasetForm
  collapsed?: boolean
  mode?: 'create' | 'edit'
  /** 'Y' = 문서별 청킹 프로파일, 'N' = 전환 전(기존 청킹 설정) */
  chunkProfUseYn?: 'Y' | 'N'
  /** 전환 전 데이터셋의 기존 청킹 설정 문구 */
  legacyChunkText?: string
  /** 선택 문서의 프로파일 분포 — null = 아직 조회 안 함 */
  profDist?: ChunkProfileDist[] | null
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: true,
  mode: 'create',
  chunkProfUseYn: 'Y',
  legacyChunkText: '',
  profDist: null,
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
</script>
