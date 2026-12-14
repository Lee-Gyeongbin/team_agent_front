<template>
  <section class="idea-comment-thread">
    <div class="inq-thread-wrap">
      <!-- 댓글·답글 입력창은 드로어 하단(IdeaDetailPanel footer)에 고정 — 스크롤과 관계없이 항상 보인다 -->
      <!-- 답글 달기·수정을 누르면 같은 자리가 '답글 작성'·'댓글 수정'으로 바뀌고, 취소·등록하면 '댓글 작성'으로 돌아온다 (작성 중이던 댓글은 유지) -->
      <Teleport
        defer
        to="#idea-comment-dock"
      >
        <InqAnsrComposer
          v-if="canComment"
          :key="composer ? `${composer.mode}-${composer.target.commentId}` : 'new'"
          class="board-comment-dock-composer"
          :class="{ 'is-reply': replyTarget || editParent }"
          :title="dockTitle"
          hide-count
          :text="composer ? text : newCommentText"
          :disabled="busy"
          :save-disabled="!canSaveDockComment"
          :placeholder="dockPlaceholder"
          :save-label="editTarget ? '수정' : '등록'"
          plain-text
          mention-path="/idea/mention/users.do"
          :hide-cancel="!composer"
          skip-auto-scroll
          @update:text="composer ? (text = $event) : (newCommentText = $event)"
          @save="submitComment(!composer)"
          @cancel="resetComposer"
        />
      </Teleport>

      <div
        ref="commentsList"
        class="inq-answer-list"
      >
        <p
          v-if="loadError"
          class="idea-comment-note"
          role="status"
        >
          {{ loadError }}
          <UiButton
            size="xs"
            variant="outline"
            @click="loadComments"
          >
            다시 불러오기
          </UiButton>
        </p>
        <p
          v-else-if="loading && !comments.length"
          class="idea-comment-note"
          role="status"
        >
          댓글을 불러오는 중입니다.
        </p>
        <UiEmpty
          v-else-if="!comments.length"
          title="등록된 댓글이 없습니다."
        />
        <template
          v-for="{ comment, depth } in orderedComments"
          :key="comment.commentId"
        >
          <article
            :id="`idea-comment-${comment.commentId}`"
            class="inq-cmt"
            :class="{
              'is-reply-target': composer?.target.commentId === comment.commentId,
              'is-mine': comment.createId === user?.userId,
            }"
            :style="{ marginInlineStart: `${depth * 24}px`, '--idea-comment-indent': `${depth * 24}px` }"
          >
            <!-- 답글 표시 — 상자 왼쪽 들여쓴 자리에 작은 L자 -->
            <span
              v-if="depth > 0"
              class="idea-comment-elbow"
              aria-hidden="true"
            />
            <div class="inq-cmt-head">
              <span
                class="idea-comment-avatar"
                aria-hidden="true"
              >
                <img
                  v-if="comment.profileImgUrl && !brokenProfileUrls.has(comment.profileImgUrl)"
                  :src="comment.profileImgUrl"
                  alt=""
                  @error="brokenProfileUrls.add(comment.profileImgUrl ?? '')"
                />
                <!-- 마이페이지 기본 프로필(.my-page-avatar-icon)과 같은 아이콘 -->
                <UiIcon
                  v-else
                  name="user"
                  size="14"
                />
              </span>
              <strong>{{ writer(comment) }}</strong>
              <span class="inq-cmt-date">{{ comment.createDt }}</span>
              <span
                v-if="isEditedAt(comment.createDt, comment.modifyDt)"
                class="inq-cmt-date"
              >
                (수정됨)
              </span>
            </div>
            <div class="idea-comment-body">
              <button
                v-if="depth === 2 && comment.parentId && !startsWithParentMention(comment)"
                type="button"
                class="inq-cmt-to"
                :aria-label="`${writer(commentsById.get(comment.parentId))}님의 상위 댓글로 이동`"
                @click="scrollToComment(comment.parentId)"
              >
                @{{ writer(commentsById.get(comment.parentId)) }}
              </button>
              <!-- eslint-disable-next-line vue/no-v-html -- sanitizeMyDocPreviewHtml(DOMPurify) 적용 -->
              <!-- 본문 앞 대댓글 표시(.idea-comment-reply-marker)를 누르면 상위 댓글로 이동해 깜빡인다 -->
              <div
                class="inq-rich inq-comment-content"
                @click="onReplyMarker($event, comment)"
                @keydown.enter="onReplyMarker($event, comment)"
                v-html="commentBodyHtml(comment)"
              />
              <!-- 본인 댓글·답글이면 삭제·수정을 답글 달기 옆에 바로 노출 (삭제와 답글 달기가 맞붙지 않게 수정을 사이에 둔다) -->
              <div
                v-if="canComment"
                class="idea-comment-actions"
              >
                <template v-if="comment.createId === user?.userId">
                  <UiButton
                    variant="ghost"
                    size="xxs"
                    :disabled="busy"
                    @click="removeComment(comment)"
                  >
                    삭제
                  </UiButton>
                  <UiButton
                    variant="ghost"
                    size="xxs"
                    :disabled="busy"
                    @click="startComposer('edit', comment)"
                  >
                    수정
                  </UiButton>
                </template>
                <UiButton
                  variant="ghost"
                  size="xxs"
                  :disabled="busy"
                  @click="startComposer('reply', comment)"
                >
                  답글 달기
                </UiButton>
              </div>
            </div>
            <button
              v-if="commentPreviews.get(comment.commentId)?.isLong"
              type="button"
              class="inq-cmt-more"
              :aria-expanded="expandedIds.has(comment.commentId)"
              @click="toggleExpanded(comment.commentId)"
            >
              {{ expandedIds.has(comment.commentId) ? '접기' : '자세히 보기' }}
            </button>
          </article>
        </template>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { UiButton, UiIcon } from '@leechanyong/ispark-ui'
import { useIdeaApi } from '~/composables/idea/useIdeaApi'
import { openConfirm } from '~/composables/useDialog'
import InqAnsrComposer from '~/components/inq/InqAnsrComposer.vue'
import type { IdeaComment, IdeaResult } from '~/types/idea'
import { sanitizeMyDocPreviewHtml } from '~/utils/myDocuments/myDocPreviewUtil'
import { highlightInqMentions, isEditedAt, splitInqMentions, toHtmlPreview } from '~/utils/inq/inqUtil'

const props = defineProps<{ ideaId: string; commentCount: number; jumpToComments: boolean; targetCommentId?: string }>()
const emit = defineEmits<{ 'comment-count': [ideaId: string, count: number] }>()
const { user } = useAuth()
const { canFunc } = usePermission()
const { fetchIdeaComments, saveIdeaComment, deleteIdeaComment } = useIdeaApi()
const comments = ref<IdeaComment[]>([])
const commentsList = ref<HTMLElement | null>(null)
const initialCommentsLoaded = ref(false)
watch(
  () => (props.jumpToComments && initialCommentsLoaded.value ? commentsList.value : null),
  (list, _previousList, onCleanup) => {
    const drawerBody = list?.closest<HTMLElement>('.ui-drawer-body')
    if (!list || !drawerBody) return
    // UiDrawer focuses its first control on the opening frame.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const offset = list.getBoundingClientRect().top - drawerBody.getBoundingClientRect().top
        drawerBody.scrollTop += offset - 6
      })
    })
    onCleanup(() => cancelAnimationFrame(frame))
  },
  { flush: 'post' },
)
const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const busy = computed(() => loading.value || saving.value)
const canComment = computed(() => !loadError.value && canFunc('/idea') && Boolean(user.value?.userId))
const newCommentText = ref('')
const text = ref('')
const composer = ref<{ mode: 'reply' | 'edit'; target: IdeaComment } | null>(null)

const commentsById = computed(() => new Map(comments.value.map((comment) => [comment.commentId, comment])))

// ── 500자 넘는 댓글·답글은 앞부분만 보여 주고 '자세히 보기'로 전체 표시 ──
const commentPreviews = computed(
  () => new Map(comments.value.map((c) => [c.commentId, toHtmlPreview(sanitizeMyDocPreviewHtml(c.content))])),
)
const expandedIds = ref(new Set<string>())
/** 불러오기 실패한 프로필 사진 URL — 기본 아이콘으로 대신 보여 준다 */
const brokenProfileUrls = ref(new Set<string>())
const commentHtml = (comment: IdeaComment) => {
  const view = commentPreviews.value.get(comment.commentId)
  if (!view) return ''
  return expandedIds.value.has(comment.commentId) ? view.full : view.preview
}
const toggleExpanded = (commentId: string) => {
  if (!expandedIds.value.delete(commentId)) expandedIds.value.add(commentId)
}
const orderedComments = computed(() => {
  const children = new Map<string | null, IdeaComment[]>()
  for (const comment of comments.value) {
    // The JSON view serializes a null parent ID as an empty string.
    const parentId = comment.parentId || null
    const siblings = children.get(parentId) ?? []
    siblings.push(comment)
    children.set(parentId, siblings)
  }
  const ordered: { comment: IdeaComment; depth: number }[] = []
  const pending = (children.get(null) ?? []).map((comment) => ({ comment, depth: 0 })).reverse()
  while (pending.length) {
    const row = pending.pop()!
    ordered.push(row)
    const replies = children.get(row.comment.commentId) ?? []
    for (let i = replies.length - 1; i >= 0; i--) {
      pending.push({ comment: replies[i]!, depth: Math.min(row.depth + 1, 2) })
    }
  }
  return ordered
})

const writer = (comment?: IdeaComment) => comment?.createNm || '사용자'

const scrollToComment = (id: string, blink = false) => {
  const target = document.getElementById(`idea-comment-${id}`)
  if (!target) return
  target.scrollIntoView({ block: 'center', behavior: 'smooth' })
  const highlightClass = blink ? 'is-blinking' : 'is-blinking-short'
  target.classList.add(highlightClass)
  setTimeout(() => target.classList.remove(highlightClass), blink ? 3000 : 2000)
}

watch(
  () => (initialCommentsLoaded.value ? props.targetCommentId : undefined),
  (id, _oldId, onCleanup) => {
    if (!id) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => scrollToComment(id, true))
    })
    onCleanup(() => cancelAnimationFrame(frame))
  },
  { flush: 'post' },
)

function checkResult<T>(result: IdeaResult<T>, fallback: string) {
  if (result.result !== 'SUCCESS') throw new Error(result.msg || fallback)
}

async function loadComments() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await fetchIdeaComments(props.ideaId)
    checkResult(result, '댓글을 불러오지 못했습니다.')
    comments.value = result.data ?? []
    emit('comment-count', props.ideaId, comments.value.length)
  } catch {
    loadError.value = '댓글을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

/** 답글 대상 댓글 — 하단 입력창이 '답글 작성'으로 바뀌고, 대상 댓글은 테두리로 표시된다 */
const replyTarget = computed(() => (composer.value?.mode === 'reply' ? composer.value.target : null))

const mentionToken = (target: IdeaComment) => `@${writer(target)}(${target.createId})`

/** 수정 대상 댓글 — 하단 입력창이 '댓글 수정'으로 바뀌고, 대상 댓글은 테두리로 표시된다 */
const editTarget = computed(() => (composer.value?.mode === 'edit' ? composer.value.target : null))

/** 답글의 답글 앞 대댓글 표시(@이름(아이디))는 서버가 붙인다 — 수정 입력창에서는 빼고 본문만 보여 준다 */
const editMention = computed(() => {
  const target = editTarget.value
  if (!target || !editParent.value) return ''
  const token = mentionToken(editParent.value)
  return target.content.startsWith(token) ? token : ''
})

/** 수정하는 글이 답글이면 그 상위 댓글 — 답글 수정은 답글 작성 창, 댓글 수정은 댓글 작성 창과 같은 모양으로 연다 */
const editParent = computed(() => commentsById.value.get(editTarget.value?.parentId ?? '') ?? null)
const dockReplyTo = computed(() => replyTarget.value ?? editParent.value)

// 새 댓글은 제목 없이 한 줄 입력창만 — 답글·수정 중일 때만 대상을 안내한다
const dockTitle = computed(() => {
  if (dockReplyTo.value) return `↳ ${writer(dockReplyTo.value)}님에게 답글`
  return editTarget.value ? '댓글 수정' : undefined
})

const dockPlaceholder = computed(
  () =>
    `${dockReplyTo.value ? `${writer(dockReplyTo.value)}님에게 답글을 입력하세요` : '댓글을 입력하세요'} (최대 3,000자)`,
)

const canSaveDockComment = computed(() => Boolean((composer.value ? text.value : newCommentText.value).trim()))

function startsWithParentMention(comment: IdeaComment) {
  const parent = commentsById.value.get(comment.parentId ?? '')
  if (!import.meta.client || !parent) return false
  const doc = new DOMParser().parseFromString(commentHtml(comment), 'text/html')
  const [part] = splitInqMentions(doc.body.textContent?.trimStart() ?? '')
  return part?.isMention && part.text === mentionToken(parent)
}

/** 본문 표시용 HTML — 멘션은 하이라이트하되, 앞에 붙은 대댓글 표시(상위 작성자)는 멘션이 아니므로 배경 없이 글자색만 준다 */
function commentBodyHtml(comment: IdeaComment) {
  const html = highlightInqMentions(commentHtml(comment))
  if (!startsWithParentMention(comment)) return html
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const marker = body.querySelector('.inq-mention')
  if (marker) {
    marker.className = 'idea-comment-reply-marker'
    // 상위 댓글로 이동하는 링크 역할 — 클릭·Enter는 onReplyMarker가 받는다
    marker.setAttribute('role', 'button')
    marker.setAttribute('tabindex', '0')
    marker.setAttribute('aria-label', `${writer(commentsById.value.get(comment.parentId ?? ''))}님의 상위 댓글로 이동`)
  }
  return body.innerHTML
}

/** 본문 앞 대댓글 표시를 누르면 상위 댓글로 스크롤하고 깜빡인다 (본문 앞에 표시가 없는 예전 글의 .inq-cmt-to 버튼과 같은 동작) */
function onReplyMarker(event: MouseEvent | KeyboardEvent, comment: IdeaComment) {
  if (!comment.parentId || !(event.target as HTMLElement).closest('.idea-comment-reply-marker')) return
  event.preventDefault()
  scrollToComment(comment.parentId)
}

function startComposer(mode: 'reply' | 'edit', target: IdeaComment) {
  // 같은 댓글의 답글 달기를 다시 누르면 답글 작성을 취소한다
  if (mode === 'reply' && replyTarget.value?.commentId === target.commentId) {
    resetComposer()
    return
  }
  composer.value = { mode, target }
  text.value = mode === 'edit' ? target.content.slice(editMention.value.length).trimStart() : ''
}

function resetComposer() {
  composer.value = null
  text.value = ''
}

async function submitComment(isNew: boolean) {
  const content = (isNew ? newCommentText.value : text.value).trim()
  if (busy.value || !canComment.value || !content) return
  saving.value = true
  try {
    const current = isNew ? null : composer.value
    const result = await saveIdeaComment(props.ideaId, {
      // 본문만 보낸다 — 답글의 답글 앞 대댓글 표시는 서버가 붙인다
      content,
      commentId: current?.mode === 'edit' ? current.target.commentId : undefined,
      parentId: current?.mode === 'reply' ? current.target.commentId : undefined,
    })
    checkResult(result, '댓글을 저장하지 못했습니다.')
    if (isNew) newCommentText.value = ''
    else resetComposer()
    await loadComments()
    if (current?.mode !== 'edit' && comments.value.some((comment) => comment.commentId === result.commentId)) {
      await nextTick()
      scrollToComment(result.commentId, true)
    }
  } catch (error) {
    openToast({ message: error instanceof Error ? error.message : '댓글을 저장하지 못했습니다.', type: 'error' })
  } finally {
    saving.value = false
  }
}

async function removeComment(comment: IdeaComment) {
  if (busy.value || !canComment.value || comment.createId !== user.value?.userId) return
  saving.value = true
  try {
    const confirmed = await openConfirm({
      title: '댓글 삭제',
      message: '댓글과 그 아래에 달린 답글을 모두 삭제하시겠습니까?',
      confirmText: '삭제',
    })
    if (!confirmed) return
    const result = await deleteIdeaComment(props.ideaId, comment.commentId)
    checkResult(result, '댓글을 삭제하지 못했습니다.')
    if (composer.value) resetComposer()
    await loadComments()
  } catch (error) {
    openToast({ message: error instanceof Error ? error.message : '댓글을 삭제하지 못했습니다.', type: 'error' })
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await loadComments()
  initialCommentsLoaded.value = true
})
</script>
