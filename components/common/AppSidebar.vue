<template>
  <aside
    class="app-sidebar"
    :class="{ 'is-expanded': isExpanded }"
  >
    <!-- 사이드바 펼침/접힘 (기본: 패널 막대, 호버: > / <) -->
    <div class="sidebar-top">
      <button
        v-if="isExpanded"
        type="button"
        class="sidebar-brand"
        aria-label="TeamAgent 홈"
        @click="navigateTo('/')"
      >
        <img
          class="sidebar-brand-logo"
          src="~/assets/icons/svg/logo-teamagent.svg"
          alt="TeamAgent"
        />
      </button>
      <button
        type="button"
        class="sidebar-btn sidebar-toggle-btn"
        :title="isExpanded ? '사이드바 닫기 (Ctrl + .)' : '사이드바 펼치기 (Ctrl + .)'"
        :aria-label="isExpanded ? '사이드바 닫기 (Ctrl + .)' : '사이드바 펼치기 (Ctrl + .)'"
        @click="toggleExpanded"
      >
        <i class="sidebar-icon sidebar-toggle-icon--default icon-sidebar-panel sidebar-toggle-icon-size" />
        <i
          class="sidebar-icon sidebar-toggle-icon--hover sidebar-toggle-icon-size"
          :class="isExpanded ? 'icon-sidebar-panel-collapse' : 'icon-sidebar-panel-expand'"
        />
      </button>
    </div>

    <!-- 통합 네비게이션: 접힘/펼침 모두 동일 마크업, CSS로 표시 제어 -->
    <nav class="sidebar-nav">
      <div class="sidebar-nav-top">
        <!-- 고정 메뉴: 새 채팅 / 에이전트 (리뉴얼 목업) -->
        <button
          type="button"
          class="sidebar-nav-item is-strong"
          :title="!isExpanded ? '새 채팅' : undefined"
          @click="onClickNewChat"
        >
          <UiIcon
            name="square-pen"
            size="18"
            class="sidebar-nav-icon"
          />
          <span class="sidebar-nav-label">새 채팅</span>
        </button>
        <button
          type="button"
          class="sidebar-nav-item"
          :class="{ 'is-active': isHomeActive }"
          :title="!isExpanded ? '홈' : undefined"
          @click="navigateTo('/chat')"
        >
          <UiIcon
            name="house"
            size="18"
            class="sidebar-nav-icon"
          />
          <span class="sidebar-nav-label">홈</span>
        </button>
        <button
          type="button"
          class="sidebar-nav-item"
          :class="{ 'is-active': isAgentPickerOpen }"
          :title="!isExpanded ? '에이전트' : undefined"
          @click="isAgentPickerOpen = true"
        >
          <UiIcon
            name="sparkles"
            size="18"
            class="sidebar-nav-icon"
          />
          <span class="sidebar-nav-label">에이전트</span>
          <span
            v-if="chatIndexAgents.length"
            class="sidebar-nav-count"
            >{{ chatIndexAgents.length }}</span
          >
        </button>
        <button
          v-for="item in topNavItems"
          :key="item.menuId"
          class="sidebar-nav-item"
          :class="{ 'is-active': isNavItemActive(item) }"
          :title="!isExpanded ? item.label : undefined"
          @click="onClickNavItem(item)"
        >
          <i
            class="sidebar-icon sidebar-nav-icon size-20"
            :class="item.icon"
          />
          <span class="sidebar-nav-label">{{ item.label }}</span>
        </button>
      </div>

      <!-- 검색기록: 펼침 상태에서만 존재 -->
      <section
        v-if="isExpanded"
        class="sidebar-section"
      >
        <div
          class="sidebar-section-head-row"
          :class="{ 'has-active-filter': isHistoryAgentFilterActive }"
        >
          <button
            type="button"
            class="sidebar-section-head"
            @click="isSearchHistoryOpen = !isSearchHistoryOpen"
          >
            <span class="sidebar-section-title">검색기록</span>
            <i
              class="icon-sidebar-arrow-down size-12 section-chevron"
              :class="{ 'is-open': isSearchHistoryOpen }"
            />
          </button>
          <DropdownMenuRoot
            v-if="hasHistoryAgentFilter"
            v-model:open="isHistoryAgentFilterOpen"
          >
            <DropdownMenuTrigger as-child>
              <button
                type="button"
                class="search-history-filter-btn"
                :class="{ 'is-active': isHistoryAgentFilterActive }"
                :title="historyAgentFilterBtnTitle"
                :aria-label="historyAgentFilterBtnTitle"
                @click.stop
              >
                <i class="icon-sliders size-16 search-history-filter-icon" />
                <span
                  v-if="isHistoryAgentFilterActive"
                  class="search-history-filter-badge"
                  aria-hidden="true"
                >
                  {{ selectedHistoryAgentIds.length }}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent
                class="sidebar-dropdown-content sidebar-history-filter-menu"
                side="bottom"
                align="end"
                :side-offset="4"
                :collision-padding="8"
              >
                <div class="sidebar-history-filter-list">
                  <DropdownMenuItem
                    v-for="opt in historyAgentFilterOptions"
                    :key="opt.agentId || HISTORY_AGENT_FILTER_GENERAL"
                    class="sidebar-dropdown-item search-history-filter-item"
                    :class="{ 'is-selected': isHistoryAgentFilterSelected(opt.agentId) }"
                    @select="(event) => onToggleHistoryAgentFilter(opt.agentId, event)"
                  >
                    <span class="search-history-filter-label">{{ opt.label }}</span>
                    <i
                      class="icon-check size-14 search-history-filter-check"
                      :class="{ 'is-visible': isHistoryAgentFilterSelected(opt.agentId) }"
                      aria-hidden="true"
                    />
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenuPortal>
          </DropdownMenuRoot>
        </div>
        <div
          v-show="isSearchHistoryOpen"
          ref="searchHistoryScrollEl"
          class="sidebar-section-body"
          @scroll="onSearchHistoryScroll"
        >
          <p
            v-if="!displayedChatRooms.length && !isSearchHistoryLoadingMore"
            class="search-history-empty"
          >
            검색기록이 없습니다.
          </p>
          <div
            v-for="(entry, historyIdx) in displayedChatRooms"
            :key="chatRoomRowKey(entry, historyIdx)"
            class="search-history-item"
            :data-room-id="normalizeChatRoomId(entry.roomId)"
            :class="{
              'is-active': activeRoomId === normalizeChatRoomId(entry.roomId),
              'is-dropdown-open': openMoreDropdownId === normalizeChatRoomId(entry.roomId),
              'is-pinned': entry.fixYn === 'Y',
              'is-revealing': searchHistoryRevealIdSet.has(normalizeChatRoomId(entry.roomId)),
            }"
            @click="onClickHistory(entry)"
          >
            <i
              v-if="entry.fixYn === 'Y'"
              class="icon-sidebar-pin size-16"
            />
            <span class="search-history-text">{{ entry.title }}</span>
            <DropdownMenuRoot
              :open="openMoreDropdownId === normalizeChatRoomId(entry.roomId)"
              @update:open="onHistoryDropdownOpenChange(entry, $event)"
            >
              <DropdownMenuTrigger as-child>
                <button
                  class="search-history-more"
                  type="button"
                  title="더보기"
                  @click.stop
                >
                  <i class="icon-sidebar-more size-20" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuPortal>
                <DropdownMenuContent
                  class="sidebar-dropdown-content sidebar-history-context-menu"
                  side="bottom"
                  align="start"
                  :side-offset="4"
                  :collision-padding="8"
                >
                  <DropdownMenuItem
                    class="sidebar-dropdown-item"
                    @select="onContextShare(entry)"
                  >
                    <i class="icon-sidebar-share size-20" />
                    <span>대화공유</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    class="sidebar-dropdown-item"
                    @select="onContextPin(entry)"
                  >
                    <i class="icon-sidebar-pin size-20" />
                    <span>{{ entry.fixYn === 'Y' ? '고정 해제' : '고정' }}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    class="sidebar-dropdown-item"
                    @select="onContextRename(entry)"
                  >
                    <i class="icon-sidebar-edit size-20" />
                    <span>이름변경</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    class="sidebar-dropdown-item type-red"
                    @select="onContextDelete(entry)"
                  >
                    <i class="icon-sidebar-delete size-20" />
                    <span>삭제</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenuPortal>
            </DropdownMenuRoot>
          </div>
          <template v-if="isSearchHistoryLoadingMore">
            <div
              v-for="sk in searchHistorySkeletonSlots"
              :key="`search-history-sk-${sk}`"
              class="search-history-skeleton-row"
              aria-hidden="true"
            >
              <span class="search-history-skeleton-bar" />
            </div>
          </template>
        </div>
      </section>

      <!-- 하단: 내 정보 줄 (아바타 · 이름 · 부서 · 설정) -->
      <div class="sidebar-nav-bottom">
        <div class="sidebar-me-row">
          <span
            class="app-avatar size-sm"
            :title="!isExpanded ? userDisplayName : undefined"
            >{{ userInitial }}</span
          >
          <span class="sidebar-me">
            <strong>{{ userDisplayName }}</strong>
            <small v-if="user?.orgNm">{{ user.orgNm }}</small>
          </span>
          <SidebarMenuDropdown
            v-if="bottomMenu"
            v-model:open="isSettingsDropdownOpen"
            :items="bottomMenu.children ?? []"
          >
            <template #trigger>
              <button
                type="button"
                class="sidebar-me-btn"
                :class="{ 'is-active': isBottomMenuActive || isSettingsDropdownOpen }"
                :title="bottomMenu.menuName"
                :aria-label="bottomMenu.menuName"
              >
                <UiIcon
                  name="settings"
                  size="18"
                />
              </button>
            </template>
          </SidebarMenuDropdown>
        </div>
      </div>
    </nav>
  </aside>

  <!-- 에이전트 전체 보기 (홈 화면과 같은 모달) -->
  <ChatAgentPickerModal
    :is-open="isAgentPickerOpen"
    :agents="chatIndexAgents"
    :selected-agent-id="null"
    @close="isAgentPickerOpen = false"
    @select="onSelectPickerAgent"
  />

  <!-- 첨부파일 공유 옵션 모달 -->
  <UiModal
    :is-open="isShareOptionModalOpen"
    title="공유 방식 선택"
    position="center"
    max-width="420px"
    @close="onShareOptionCancel"
  >
    <ChatRoomShareOptionModal
      :is-open="isShareOptionModalOpen"
      @confirm="onShareOptionConfirm"
      @cancel="onShareOptionCancel"
    />
  </UiModal>

  <!-- 대화 공유 링크 모달 -->
  <UiModal
    :is-open="isShareModalOpen"
    title="공유 가능한 공개 링크"
    position="center"
    max-width="480px"
    @close="handleShareModalClose"
  >
    <ChatRoomShareModal
      :share-token="sharingShareToken"
      @close="handleShareModalClose"
    />
  </UiModal>

  <!-- 검색기록 타이틀 변경 모달 -->
  <UiModal
    :is-open="isRenameModalOpen"
    title="검색기록 이름 변경"
    position="center"
    max-width="420px"
    @close="handleRenameModalClose"
  >
    <ChatRoomRenameModal
      :room="renamingRoom"
      @save="handleSaveRename"
      @close="handleRenameModalClose"
    />
  </UiModal>
</template>

<script setup lang="ts">
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'radix-vue'
import { UiIcon } from '@leechanyong/ispark-ui'
import type { MenuItem } from '~/types/menu'
import type { ChatRoom } from '~/types/chat'
import type { Agent } from '~/types/agent'
import { chatIndexAgents, handleSelectChatIndexAgents } from '~/composables/chat/useChatAgentRegistry'
import { normalizeChatRoomId, parseChatRoomIdFromChatPath } from '~/utils/chat/chatRoomIdUtil'
const {
  chatRoomList,
  agtFilterList,
  chatRoomListSliceResetPending,
  selectChatRoomList,
  handleRenameChatRoom,
  handleDeleteChatRoom,
  handlePinChatRoom,
  handleCheckRoomAttachment,
  handleBuildShareToken,
} = useChatRooms()
const route = useRoute()
const { menuList } = useMenu()
const SETTING_MENU_ID = 'ME000003'

/** 검색기록: 초기 표시 개수, 스크롤 하단 시 추가 로드 단위 (클라이언트 슬라이스) */
const SEARCH_HISTORY_INITIAL = 30
const SEARCH_HISTORY_LOAD_MORE = 5
/** 스켈레톤 표시 후 실제 행을 붙이기까지 지연 (ms) */
const SEARCH_HISTORY_LOAD_DELAY_MS = 1420
/** 하단에서 이 px 이내면 추가 로드 시도 */
const SEARCH_HISTORY_NEAR_BOTTOM_PX = 40
/**
 * 로드 직후 맨 아래에서 띄울 여백(px).
 * 반드시 `SEARCH_HISTORY_NEAR_BOTTOM_PX`보다 커야, 힌트 적용 후에도 연속 로드가 다시 걸리지 않음.
 */
const SEARCH_HISTORY_TAIL_HINT_GAP_PX = SEARCH_HISTORY_NEAR_BOTTOM_PX + 24
/** 에이전트 필터 — agentId가 null/'' 인 일반질의 채팅방용 sentinel */
const HISTORY_AGENT_FILTER_GENERAL = '__GENERAL__'

const searchHistoryVisibleCount = ref(SEARCH_HISTORY_INITIAL)
/** 에이전트 필터 — 빈 배열이면 전체 표시 */
const selectedHistoryAgentIds = ref<string[]>([])
const isHistoryAgentFilterOpen = ref(false)
const isSearchHistoryLoadingMore = ref(false)
const pendingSearchHistorySkeletonCount = ref(0)
const searchHistoryRevealIdSet = shallowRef<Set<string>>(new Set())

/** API가 숫자/문자 혼재로 내려줄 때 :key·활성 행·드롭다운 open 상태가 어긋나 DOM 재사용 버그가 나지 않도록 통일 */
function chatRoomRowKey(entry: ChatRoom, idx: number) {
  const id = normalizeChatRoomId(entry.roomId)
  return id ? id : `room-unknown-${idx}`
}

function normalizeHistoryAgentId(id?: string | null) {
  return String(id ?? '').trim()
}

const sortedAgtFilterList = computed(() => [...agtFilterList.value].sort((a, b) => a.sortOrd - b.sortOrd))

const hasHistoryAgentFilter = computed(
  () =>
    sortedAgtFilterList.value.length > 0 || chatRoomList.value.some((room) => !normalizeHistoryAgentId(room.agentId)),
)

const historyAgentFilterOptions = computed(() => [
  { agentId: HISTORY_AGENT_FILTER_GENERAL, label: '일반검색' },
  ...sortedAgtFilterList.value.map((item) => ({
    agentId: item.agentId,
    label: item.agentNm,
  })),
])

const isHistoryAgentFilterActive = computed(() => selectedHistoryAgentIds.value.length > 0)

const historyAgentFilterBtnTitle = computed(() => {
  if (!isHistoryAgentFilterActive.value) return '에이전트 필터'
  return `에이전트 필터 (${selectedHistoryAgentIds.value.length}개 적용)`
})

const selectedHistoryAgentIdSet = computed(() => new Set(selectedHistoryAgentIds.value))

function resolveHistoryAgentFilterId(agentId: string) {
  if (agentId === HISTORY_AGENT_FILTER_GENERAL) return HISTORY_AGENT_FILTER_GENERAL
  return normalizeHistoryAgentId(agentId)
}

function isHistoryAgentFilterSelected(agentId: string) {
  return selectedHistoryAgentIdSet.value.has(resolveHistoryAgentFilterId(agentId))
}

const filteredChatRoomList = computed(() => {
  const filterIds = selectedHistoryAgentIdSet.value
  if (!filterIds.size) return chatRoomList.value
  return chatRoomList.value.filter((room) => {
    const roomAgentId = normalizeHistoryAgentId(room.agentId)
    if (filterIds.has(HISTORY_AGENT_FILTER_GENERAL) && !roomAgentId) return true
    return !!roomAgentId && filterIds.has(roomAgentId)
  })
})

function onToggleHistoryAgentFilter(agentId: string, event: Event) {
  event.preventDefault()
  const id = resolveHistoryAgentFilterId(agentId)
  if (!id) return
  const current = selectedHistoryAgentIds.value
  if (current.includes(id)) {
    selectedHistoryAgentIds.value = current.filter((item) => item !== id)
    return
  }
  selectedHistoryAgentIds.value = [...current, id]
}

const displayedChatRooms = computed(() => {
  const list = filteredChatRoomList.value
  const n = Math.min(searchHistoryVisibleCount.value, list.length)
  return list.slice(0, n)
})

const searchHistorySkeletonSlots = computed(() => {
  const n = pendingSearchHistorySkeletonCount.value
  if (n <= 0) return []
  return Array.from({ length: n }, (_, i) => i)
})

const searchHistoryScrollEl = ref<HTMLElement | null>(null)

let searchHistoryLoadMoreRaf = 0
let searchHistoryLoadMoreTimer: ReturnType<typeof setTimeout> | null = null
let searchHistoryRevealClearTimer: ReturnType<typeof setTimeout> | null = null

/** `scrollTop`을 코드에서 바꿀 때 생기는 scroll 이벤트로 인한 연속 로드 방지 (ms) */
const SEARCH_HISTORY_SUPPRESS_SCROLL_LOAD_MS = 72
let searchHistorySuppressLoadScrollUntil = 0

function applySearchHistoryScrollLayout(layout: () => void) {
  searchHistorySuppressLoadScrollUntil = performance.now() + SEARCH_HISTORY_SUPPRESS_SCROLL_LOAD_MS
  layout()
}

function pinSearchHistoryScrollToBottom() {
  const el = searchHistoryScrollEl.value
  if (!el) return
  applySearchHistoryScrollLayout(() => {
    el.scrollTop = Math.max(0, el.scrollHeight - el.clientHeight)
  })
}

/** 추가 로드 직후: 아직 숨겨진 검색기록이 있으면 스크롤을 살짝 올려 ‘더 있음’이 보이게 함 */
function adjustSearchHistoryScrollAfterLoadMore() {
  const el = searchHistoryScrollEl.value
  if (!el) return
  applySearchHistoryScrollLayout(() => {
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
    const hasMoreBelow = searchHistoryVisibleCount.value < filteredChatRoomList.value.length
    const gapPx = hasMoreBelow ? SEARCH_HISTORY_TAIL_HINT_GAP_PX : 0
    el.scrollTop = Math.max(0, maxScroll - gapPx)
  })
}

function resetSearchHistoryLoadMoreUi() {
  if (searchHistoryLoadMoreTimer) {
    clearTimeout(searchHistoryLoadMoreTimer)
    searchHistoryLoadMoreTimer = null
  }
  if (searchHistoryRevealClearTimer) {
    clearTimeout(searchHistoryRevealClearTimer)
    searchHistoryRevealClearTimer = null
  }
  isSearchHistoryLoadingMore.value = false
  pendingSearchHistorySkeletonCount.value = 0
  searchHistoryRevealIdSet.value = new Set()
}

watch(chatRoomList, () => {
  resetSearchHistoryLoadMoreUi()
  if (chatRoomListSliceResetPending.value) {
    searchHistoryVisibleCount.value = Math.min(SEARCH_HISTORY_INITIAL, filteredChatRoomList.value.length)
    chatRoomListSliceResetPending.value = false
  }
})

watch(selectedHistoryAgentIds, () => {
  resetSearchHistoryLoadMoreUi()
  searchHistoryVisibleCount.value = Math.min(SEARCH_HISTORY_INITIAL, filteredChatRoomList.value.length)
})

watch(
  () => filteredChatRoomList.value.length,
  (len) => {
    if (searchHistoryVisibleCount.value > len) {
      searchHistoryVisibleCount.value = len
    }
  },
)

function finishSearchHistoryLoadMore() {
  searchHistoryLoadMoreTimer = null
  const list = filteredChatRoomList.value
  const prev = searchHistoryVisibleCount.value
  const total = list.length
  const add = Math.min(SEARCH_HISTORY_LOAD_MORE, total - prev)
  if (add <= 0) {
    isSearchHistoryLoadingMore.value = false
    pendingSearchHistorySkeletonCount.value = 0
    return
  }
  const addedIds = list.slice(prev, prev + add).map((r) => normalizeChatRoomId(r.roomId))
  searchHistoryVisibleCount.value = prev + add
  isSearchHistoryLoadingMore.value = false
  pendingSearchHistorySkeletonCount.value = 0
  searchHistoryRevealIdSet.value = new Set(addedIds)
  if (searchHistoryRevealClearTimer) clearTimeout(searchHistoryRevealClearTimer)
  searchHistoryRevealClearTimer = setTimeout(() => {
    searchHistoryRevealClearTimer = null
    searchHistoryRevealIdSet.value = new Set()
  }, 1520)

  void nextTick(() => {
    requestAnimationFrame(() => {
      adjustSearchHistoryScrollAfterLoadMore()
    })
  })
}

function beginSearchHistoryLoadMore() {
  if (isSearchHistoryLoadingMore.value) return
  const prev = searchHistoryVisibleCount.value
  const total = filteredChatRoomList.value.length
  if (prev >= total) return

  const add = Math.min(SEARCH_HISTORY_LOAD_MORE, total - prev)
  isSearchHistoryLoadingMore.value = true
  pendingSearchHistorySkeletonCount.value = add
  searchHistoryLoadMoreTimer = setTimeout(finishSearchHistoryLoadMore, SEARCH_HISTORY_LOAD_DELAY_MS)

  void nextTick(() => {
    requestAnimationFrame(() => {
      pinSearchHistoryScrollToBottom()
    })
  })
}

function onSearchHistoryScroll(ev: Event) {
  if (performance.now() < searchHistorySuppressLoadScrollUntil) return
  if (isSearchHistoryLoadingMore.value) return
  const el = ev.target as HTMLElement
  const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
  if (distanceFromBottom > SEARCH_HISTORY_NEAR_BOTTOM_PX) return
  if (searchHistoryVisibleCount.value >= filteredChatRoomList.value.length) return
  if (searchHistoryLoadMoreRaf) return

  searchHistoryLoadMoreRaf = requestAnimationFrame(() => {
    searchHistoryLoadMoreRaf = 0
    if (searchHistoryVisibleCount.value >= filteredChatRoomList.value.length) return
    beginSearchHistoryLoadMore()
  })
}

onUnmounted(() => {
  if (searchHistoryLoadMoreRaf) {
    cancelAnimationFrame(searchHistoryLoadMoreRaf)
    searchHistoryLoadMoreRaf = 0
  }
  resetSearchHistoryLoadMoreUi()
})

/** 사이드바 펼침 상태 기억 (리뉴얼: 기본 펼침) */
const SIDEBAR_EXPANDED_STORAGE_KEY = 'ta-sidebar-expanded'
const isExpanded = ref(import.meta.client ? localStorage.getItem(SIDEBAR_EXPANDED_STORAGE_KEY) !== 'N' : true)
const isAgentPickerOpen = ref(false)

const { user } = useAuth()
const userDisplayName = computed(() => user.value?.userNm || '사용자')
const userInitial = computed(() => userDisplayName.value.charAt(0))

const isHomeActive = computed(() => route.path === '/chat' || route.path === '/chat/')

/** 새 채팅 — 홈으로 가면서 입력·에이전트 선택을 비운다 (홈이 new 쿼리를 받아 초기화) */
function onClickNewChat() {
  navigateTo({ path: '/chat', query: { new: String(Date.now()) } })
}

/** 에이전트 선택 → 홈으로 이동해 입력창에 적용 (홈이 agentId 쿼리를 받아 선택) */
function onSelectPickerAgent(agent: Agent) {
  isAgentPickerOpen.value = false
  navigateTo({ path: '/chat', query: { agentId: agent.agentId } })
}

// 에이전트 개수 표시용 — 목록은 중복 요청 방지되는 공용 로더 사용
onMounted(() => {
  void handleSelectChatIndexAgents()
})
const isSearchHistoryOpen = ref(true)
const isSettingsDropdownOpen = ref(false)
/** 검색기록 항목 중 '더보기' 드롭다운이 열린 roomId (normalize된 문자열) */
const openMoreDropdownId = ref<string | null>(null)

function onHistoryDropdownOpenChange(entry: ChatRoom, open: boolean) {
  openMoreDropdownId.value = open ? normalizeChatRoomId(entry.roomId) : null
}

// URL 경로 기준 활성 방 — 동적 라우트 전환 시 params 반영 타이밍보다 일관됨
const activeRoomId = computed(() => parseChatRoomIdFromChatPath(route.path))

// 사이드바 너비를 CSS 변수로 전달 (채팅 패널 레이아웃 계산용)
watch(
  isExpanded,
  (val) => {
    document.documentElement.style.setProperty('--sidebar-width', val ? `${272}px` : `${68}px`)
    if (import.meta.client) localStorage.setItem(SIDEBAR_EXPANDED_STORAGE_KEY, val ? 'Y' : 'N')
  },
  { immediate: true },
)

async function onClickHistory(entry: ChatRoom) {
  const id = normalizeChatRoomId(entry.roomId)
  if (!id) return
  // 다른 행 클릭 시 열려 있던 더보기·radix 상태가 클릭/네비를 방해하지 않도록 닫음
  openMoreDropdownId.value = null
  const targetPath = `/chat/${id}`
  if (route.path === targetPath || route.path === `${targetPath}/`) return
  await navigateTo({ path: targetPath })
}

/** 라우트상 활성 방이 클라이언트 슬라이스 밖이면 표시 개수를 늘려 하이라이트·클릭 대상이 일치하도록 함 */
function ensureSearchHistoryShowsRoom(roomIdNorm: string) {
  if (!roomIdNorm) return
  const idx = filteredChatRoomList.value.findIndex((r) => normalizeChatRoomId(r.roomId) === roomIdNorm)
  if (idx < 0) return
  const need = idx + 1
  if (searchHistoryVisibleCount.value < need) {
    searchHistoryVisibleCount.value = Math.min(need, filteredChatRoomList.value.length)
  }
}

function scrollActiveHistoryRowIntoView(roomIdNorm: string) {
  if (!isExpanded.value || !isSearchHistoryOpen.value || !roomIdNorm) return
  const container = searchHistoryScrollEl.value
  if (!container) return
  const escaped =
    typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(roomIdNorm)
      : roomIdNorm.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  const row = container.querySelector<HTMLElement>(`[data-room-id="${escaped}"]`)
  row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

watch([activeRoomId, filteredChatRoomList, isExpanded, isSearchHistoryOpen], async ([id]) => {
  ensureSearchHistoryShowsRoom(id)
  await nextTick()
  requestAnimationFrame(() => scrollActiveHistoryRowIntoView(id))
})

function toggleExpanded() {
  isExpanded.value = !isExpanded.value
}

/** 단축키 무시: 텍스트 입력 중에는 사이드바 토글하지 않음 */
function isSidebarShortcutWritingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return Boolean(target.closest('[contenteditable="true"]'))
}

/** 전역: Ctrl + . → 사이드바 펼침/접힘 (기본 레이아웃에서만 등록됨) */
const SIDEBAR_TOGGLE_SHORTCUT_OPTS: AddEventListenerOptions = { capture: true }
function onSidebarToggleShortcut(ev: KeyboardEvent) {
  if (!ev.ctrlKey || ev.altKey || ev.shiftKey || ev.metaKey) return
  if (ev.code !== 'Period' && ev.key !== '.') return
  if (isSidebarShortcutWritingTarget(ev.target)) return
  ev.preventDefault()
  toggleExpanded()
}

onUnmounted(() => {
  if (import.meta.client) {
    window.removeEventListener('keydown', onSidebarToggleShortcut, SIDEBAR_TOGGLE_SHORTCUT_OPTS)
  }
})

const sidebarMenuList = computed(() => {
  let ideaMenu: MenuItem | undefined

  const filterMenus = (items: MenuItem[]): MenuItem[] =>
    items.flatMap((item) => {
      const path = item.srcPath?.replace(/\/$/, '')
      if (path === '/idea') {
        ideaMenu ??= { ...item, srcPath: path, icon: 'icon-sidebar-idea' }
        return []
      }
      if (path === '/idea-manage' || path === '/idea_manage') return []
      if (!item.children?.length) return [item]

      const children = filterMenus(item.children)
      return children.length || item.srcPath ? [{ ...item, children }] : []
    })

  const menus = filterMenus(menuList.value)
  if (ideaMenu) {
    const dashboardIndex = menus.findIndex((item) => item.srcPath?.replace(/\/$/, '') === '/data-dashboard')
    const settingsIndex = menus.findIndex((item) => item.menuId === SETTING_MENU_ID)
    const fallbackIndex = settingsIndex >= 0 ? settingsIndex : menus.length
    const ideaIndex = dashboardIndex >= 0 ? dashboardIndex + 1 : fallbackIndex
    menus.splice(ideaIndex, 0, ideaMenu)
  }
  return menus
})

const topNavItems = computed(() => {
  return sidebarMenuList.value
    .filter((item: MenuItem) => item.menuId !== SETTING_MENU_ID)
    .map((item: MenuItem) => ({
      menuId: item.menuId,
      icon: item.icon,
      label: item.menuName,
      path: item.srcPath,
    }))
})

const bottomMenu = computed(() => {
  return sidebarMenuList.value.find((item: MenuItem) => item.menuId === SETTING_MENU_ID) ?? null
})

type NavItem = (typeof topNavItems)['value'][number]

function findActiveMenuId(items: MenuItem[], path: string): { menuId: string; pathLen: number } | null {
  let best: { menuId: string; pathLen: number } | null = null
  for (const item of items) {
    const p = item.srcPath
    if (p) {
      const isMatch = path === p || path.startsWith(`${p}/`)
      if (isMatch && (!best || p.length > best.pathLen)) {
        best = { menuId: item.menuId, pathLen: p.length }
      }
    }
    if (item.children?.length) {
      const childBest = findActiveMenuId(item.children, path)
      if (childBest && (!best || childBest.pathLen > best.pathLen)) {
        best = childBest
      }
    }
  }
  return best
}

const activeMenuId = computed(() => {
  const result = findActiveMenuId(sidebarMenuList.value, route.path)
  return result?.menuId ?? null
})

const isNavItemActive = (item: NavItem) => item.menuId === activeMenuId.value

const isBottomMenuActive = computed(() => {
  const menu = bottomMenu.value
  const children = menu?.children
  if (!children?.length) return false
  const hasMatchingDescendant = (items: MenuItem[]): boolean => {
    const path = route.path
    for (const item of items) {
      if (item.srcPath && (path === item.srcPath || path.startsWith(`${item.srcPath}/`))) {
        return true
      }
      if (item.children?.length && hasMatchingDescendant(item.children)) return true
    }
    return false
  }
  return hasMatchingDescendant(children)
})

function onClickNavItem(item: NavItem) {
  if (item.path) navigateTo(item.path)
}

// 대화방 이름 변경 모달
const isRenameModalOpen = ref(false)
const renamingRoom = ref<ChatRoom | null>(null)

function handleRenameModalClose() {
  isRenameModalOpen.value = false
  renamingRoom.value = null
}

async function handleSaveRename(roomTitle: string) {
  if (!renamingRoom.value) return
  await handleRenameChatRoom(renamingRoom.value, roomTitle)
  handleRenameModalClose()
}

// 공유 옵션 모달 (첨부파일 있는 경우만 표시)
const isShareOptionModalOpen = ref(false)
const pendingShareRoomId = ref('')

// 공유 링크 모달
const isShareModalOpen = ref(false)
const sharingShareToken = ref('')

function handleShareModalClose() {
  isShareModalOpen.value = false
  sharingShareToken.value = ''
}

/** 토큰 발급 후 공유 링크 모달 오픈 */
async function proceedShareToken(roomId: string, includeAttachment: 'Y' | 'N') {
  const token = await handleBuildShareToken(roomId, includeAttachment)
  if (!token) return
  sharingShareToken.value = token
  isShareModalOpen.value = true
}

// 검색기록 컨텍스트 메뉴 액션
async function onContextShare(entry: ChatRoom) {
  const hasAttachment = await handleCheckRoomAttachment(entry.roomId)
  if (hasAttachment) {
    // 첨부파일 있음 → 옵션 모달 표시
    pendingShareRoomId.value = entry.roomId
    isShareOptionModalOpen.value = true
  } else {
    // 첨부파일 없음 → 바로 토큰 발급
    await proceedShareToken(entry.roomId, 'Y')
  }
}

async function onShareOptionConfirm(includeAttachment: 'Y' | 'N') {
  isShareOptionModalOpen.value = false
  await proceedShareToken(pendingShareRoomId.value, includeAttachment)
  pendingShareRoomId.value = ''
}

function onShareOptionCancel() {
  isShareOptionModalOpen.value = false
  pendingShareRoomId.value = ''
}
async function onContextPin(_entry: ChatRoom) {
  await handlePinChatRoom(_entry)
}
function onContextRename(entry: ChatRoom) {
  renamingRoom.value = entry
  isRenameModalOpen.value = true
}
async function onContextDelete(entry: ChatRoom) {
  await handleDeleteChatRoom(entry)
}

onMounted(async () => {
  if (import.meta.client) {
    window.addEventListener('keydown', onSidebarToggleShortcut, SIDEBAR_TOGGLE_SHORTCUT_OPTS)
  }
  // 채팅방 목록 조회
  await selectChatRoomList()
})
</script>
