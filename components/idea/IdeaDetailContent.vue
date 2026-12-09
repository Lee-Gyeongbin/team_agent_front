<template>
  <!-- 제목·작성 정보·본문·첨부를 한 상자로 묶는다 -->
  <div class="idea-detail-card">
    <!-- 문의하기 상세의 "문의내역"과 같은 소제목 -->
    <h3 class="inq-section-heading">아이디어 내용</h3>
    <div class="notice-detail-header">
      <div class="idea-detail-title-row">
        <UiBadge
          class="idea-detail-type-badge"
          variant="default"
          size="sm"
        >
          {{ idea.ideaTypeNm }}
        </UiBadge>
        <h4 class="notice-detail-title">{{ idea.title }}</h4>
      </div>
      <!-- 문의하기 상세와 같이 제목과 작성자 줄 사이에 둔다 -->
      <p
        v-if="idea.agentNm"
        class="notice-detail-meta"
      >
        에이전트: {{ idea.agentNm }}
      </p>
      <div class="idea-detail-meta-row">
        <div class="notice-detail-meta detail-meta-line">
          <p class="notice-detail-writer"><span class="detail-meta-label">작성자</span> {{ idea.createNm }}</p>
          <span
            class="detail-meta-divider"
            aria-hidden="true"
          />
          <p class="notice-detail-date"><span class="detail-meta-label">작성일</span> {{ idea.createDt }}</p>
        </div>
        <UiButton
          class="idea-detail-like-button"
          :variant="idea.likedYn === 'Y' ? 'primary' : 'outline'"
          size="xs"
          :aria-pressed="idea.likedYn === 'Y'"
          @click="$emit('like')"
        >
          <template #icon-left>
            <UiIcon
              name="thumbs-up"
              size="16"
            />
          </template>
          추천 {{ idea.likeCnt }}
        </UiButton>
      </div>
    </div>

    <div class="notice-detail-body">
      <!-- eslint-disable vue/no-v-html — sanitizeMyDocPreviewHtml(DOMPurify) 적용 -->
      <div
        class="notice-content-box inq-rich"
        @wheel="containDetailBodyWheel"
        v-html="contentHtml"
      />
      <!-- eslint-enable vue/no-v-html -->
    </div>

    <IdeaFileList
      v-if="idea.fileList.length"
      class="idea-file-list-ro"
      :file-list="idea.fileList"
      @preview="openPreview"
    />
  </div>

  <ChatAttachmentPreviewModal
    :is-open="Boolean(previewFile)"
    :file-name="previewFile?.fileNm ?? ''"
    mime-type=""
    :fetch-preview="fetchPreview"
    @close="previewFile = null"
  />
</template>

<script setup lang="ts">
import { UiBadge, UiButton, UiIcon } from '@leechanyong/ispark-ui'
import { useIdeaApi } from '~/composables/idea/useIdeaApi'
import type { IdeaDetail, IdeaFile } from '~/types/idea'
import { containDetailBodyWheel } from '~/utils/inq/inqUtil'
import { sanitizeMyDocPreviewHtml } from '~/utils/myDocuments/myDocPreviewUtil'

interface Props {
  idea: IdeaDetail
}

const props = defineProps<Props>()
/** 서버는 받은 HTML을 그대로 저장하므로 출력 직전에 DOMPurify로 거른다 */
const contentHtml = computed(() => sanitizeMyDocPreviewHtml(props.idea.content))
const { fetchIdeaFilePreview } = useIdeaApi()
const previewFile = ref<IdeaFile | null>(null)

const openPreview = (file: IdeaFile) => {
  previewFile.value = file
}
const fetchPreview = () => {
  const id = previewFile.value?.ideaFileId
  if (!id) throw new Error('첨부파일을 찾을 수 없습니다.')
  return fetchIdeaFilePreview(id)
}
watch(
  () => props.idea.ideaId,
  () => {
    previewFile.value = null
  },
)

defineEmits<{
  like: []
}>()
</script>
