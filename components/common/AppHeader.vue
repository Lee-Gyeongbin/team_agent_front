<template>
  <header class="app-header">
    <nav
      v-if="breadcrumbs.length"
      class="header-title-wrap"
      aria-label="현재 위치"
    >
      <template
        v-for="(name, idx) in breadcrumbs"
        :key="`${idx}-${name}`"
      >
        <span
          v-if="idx > 0"
          class="header-crumb-sep"
          aria-hidden="true"
          >/</span
        >
        <span
          class="header-crumb"
          :class="{ 'is-current': idx === breadcrumbs.length - 1 }"
          :aria-current="idx === breadcrumbs.length - 1 ? 'page' : undefined"
          >{{ name }}</span
        >
      </template>
    </nav>
    <!-- 채팅방 화면: 브레드크럼 대신 채팅방 이름 (TeamAgent_AI_Renewal.html .chat-title) -->
    <div
      v-else-if="chatRoomTitle"
      class="header-chat-title"
      :title="chatRoomTitle"
    >
      {{ chatRoomTitle }}
    </div>
    <div class="header-actions">
      <!-- 즉시번역 설정 -->
      <AppInstantTranslatePanel />

      <!-- 알림 -->
      <AppNotificationPanel />

      <!-- 계정 메뉴: 내 정보 · 포인트 컬러 · 개인 설정 · 로그아웃 -->
      <DropdownMenuRoot v-model:open="isAccountMenuOpen">
        <DropdownMenuTrigger as-child>
          <button
            type="button"
            class="app-avatar header-avatar-btn"
            aria-label="계정 메뉴"
            :title="userDisplayName"
          >
            {{ userInitial }}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent
            class="header-account-menu"
            align="end"
            :side-offset="8"
            :collision-padding="8"
          >
            <div class="header-account">
              <span class="app-avatar size-lg">{{ userInitial }}</span>
              <div class="header-account-copy">
                <strong>{{ userDisplayName }}</strong>
                <small>{{ userSubText }}</small>
              </div>
            </div>
            <div class="header-menu-div" />
            <div class="header-menu-label">포인트 컬러</div>
            <div class="header-swatch-grp">
              <button
                v-for="theme in themeColors"
                :key="theme.key"
                type="button"
                class="header-swatch"
                :style="{ backgroundColor: theme.primary, color: theme.primary }"
                :title="theme.name"
                :aria-label="theme.name"
                :aria-pressed="currentThemeKey === theme.key"
                @click="onSelectTheme(theme)"
              >
                <UiIcon
                  v-if="currentThemeKey === theme.key"
                  name="check"
                  size="14"
                />
              </button>
            </div>
            <div class="header-menu-div" />
            <DropdownMenuItem
              class="header-menu-item"
              @select="navigateTo('/my-page')"
            >
              <UiIcon
                name="user"
                size="18"
              />
              <span>개인 설정</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="isLoggedIn"
              class="header-menu-item type-danger"
              @select="onClickLogout"
            >
              <UiIcon
                name="log-out"
                size="18"
              />
              <span>로그아웃</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>
    </div>
  </header>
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
import AppInstantTranslatePanel from '~/components/common/AppInstantTranslatePanel.vue'
import type { ThemeColor } from '~/composables/useTheme'
import type { MenuItem } from '~/types/menu'
import { useChatRooms } from '~/composables/chat/useChatRooms'
import { parseChatRoomIdFromChatPath, normalizeChatRoomId } from '~/utils/chat/chatRoomIdUtil'

const route = useRoute()
const { user, isLoggedIn, logout } = useAuth()
const { menuList } = useMenu()
const { themeColors, currentThemeKey, applyTheme } = useTheme()

const { chatRoom, chatRoomList } = useChatRooms()

// 채팅방 이름 — 사이드바 검색기록 목록(title)에서 찾고, 방금 만든 방처럼 목록 갱신 전이면 현재 채팅방 값 사용
// 백엔드 null 은 "" 로 오므로 || 로 다음 값으로 넘긴다
const chatRoomTitle = computed(() => {
  const roomId = parseChatRoomIdFromChatPath(route.path)
  if (!roomId) return ''
  const listed = chatRoomList.value.find((room) => normalizeChatRoomId(room.roomId) === roomId)
  if (listed) return listed.title || listed.roomTitle || ''
  if (normalizeChatRoomId(chatRoom.value.roomId) === roomId)
    return chatRoom.value.roomTitle || chatRoom.value.title || ''
  return ''
})

// 헤더 타이틀 제외 목록 (검색하기 등 별도 헤더를 가진 페이지)
const EXCLUDE_TITLES = ['검색하기']

// 현재 라우트에 매칭되는 메뉴의 경로(상위 메뉴명 → 현재 메뉴명) 추출
// 예: 설정 / AI운영 / 컨텐츠저장소 — 마지막 항목이 현재 화면
const breadcrumbs = computed<string[]>(() => {
  const path = route.path
  const result: { names: string[]; pathLen: number } = { names: [], pathLen: 0 }
  const search = (items: MenuItem[], parents: string[]) => {
    for (const item of items) {
      if (item.srcPath && (path === item.srcPath || path.startsWith(`${item.srcPath}/`))) {
        if (item.srcPath.length > result.pathLen) {
          result.names = [...parents, item.menuName]
          result.pathLen = item.srcPath.length
        }
      }
      if (item.children?.length) search(item.children, [...parents, item.menuName])
    }
  }
  search(menuList.value, [])
  const current = result.names[result.names.length - 1]
  if (!current || EXCLUDE_TITLES.includes(current)) return []
  return result.names
})

// ── 계정 메뉴 (리뉴얼: 테마색·내 정보·로그아웃 통합) ─────
const isAccountMenuOpen = ref(false)
const userDisplayName = computed(() => user.value?.userNm || '사용자')
const userInitial = computed(() => userDisplayName.value.charAt(0))
const userSubText = computed(() => [user.value?.orgNm, user.value?.email].filter(Boolean).join(' · '))

// 색을 고른 뒤에도 메뉴는 열어 둔다 (목업 동작)
const onSelectTheme = (theme: ThemeColor) => {
  applyTheme(theme)
}

const onClickLogout = () => {
  logout()
}
</script>
