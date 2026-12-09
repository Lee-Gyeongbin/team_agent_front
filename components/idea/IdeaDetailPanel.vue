<template>
  <UiDrawer
    :open="isOpen"
    title="아이디어 상세"
    position="right"
    width="65vw"
    show-resize
    show-fullscreen
    persist-key="idea-detail"
    :confirm-before-close="false"
    @update:open="(v) => !v && $emit('close')"
  >
    <template #header>
      <DetailDrawerHeader
        title="아이디어 상세"
        :show-nav="Boolean(idea)"
        :has-prev="hasPrev"
        :has-next="hasNext"
        @move="(step) => $emit('move', step)"
      />
    </template>
    <!-- 댓글+답글이 2개 이하면 본문 높이 제한 없이 전체 표시 -->
    <div
      v-if="idea"
      class="notice-detail-panel idea-detail-panel"
      :class="{ 'is-body-full': idea.commentCnt <= 2 }"
    >
      <IdeaDetailContent
        :idea="idea"
        @like="$emit('like')"
      />
      <IdeaComments
        v-if="isOpen"
        :key="idea.ideaId"
        :idea-id="idea.ideaId"
        :comment-count="idea.commentCnt"
        :jump-to-comments="jumpToComments"
        :target-comment-id="targetCommentId"
        @comment-count="(ideaId, count) => $emit('comment-count', ideaId, count)"
      />
    </div>

    <template
      v-if="idea"
      #footer
    >
      <!-- 새 댓글 입력창 자리 — IdeaComments가 Teleport로 넣는다 (드로어 하단 고정) -->
      <div
        id="idea-comment-dock"
        class="board-comment-dock"
      />
      <!-- 수정은 작성자 본인만, 삭제는 본인 또는 관리자 -->
      <div
        v-if="isMine || isAdmin"
        class="modal-side-footer"
      >
        <UiButton
          v-if="isMine"
          variant="line-secondary"
          size="md"
          @click="$emit('edit')"
        >
          수정
        </UiButton>
        <UiButton
          variant="danger-line"
          size="md"
          @click="$emit('delete')"
        >
          삭제
        </UiButton>
      </div>
    </template>
  </UiDrawer>
</template>

<script setup lang="ts">
import { UiButton, UiDrawer } from '@leechanyong/ispark-ui'
import DetailDrawerHeader from '~/components/common/DetailDrawerHeader.vue'
import IdeaComments from '~/components/idea/IdeaComments.vue'
import type { IdeaDetail } from '~/types/idea'

interface Props {
  isOpen: boolean
  idea: IdeaDetail | null
  jumpToComments: boolean
  targetCommentId?: string
  isMine: boolean
  /** 목록에서 위(이전글)·아래(다음글) 글이 있는지 */
  hasPrev: boolean
  hasNext: boolean
}

const props = defineProps<Props>()

const isAdmin = computed(() => props.idea?.adminYn === 'Y')

defineEmits<{
  close: []
  like: []
  'comment-count': [ideaId: string, count: number]
  edit: []
  delete: []
  move: [step: -1 | 1]
}>()

// 열릴 때마다 1/2 너비를 기본 선택 (헤더의 가운데 버튼이 선택된 상태)
watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    try {
      localStorage.setItem('ui-drawer-preset:idea-detail', 'half')
    } catch {
      // 저장소 차단 시 기본 너비로 열린다
    }
  },
  { flush: 'sync' },
)
</script>
