<template>
  <header class="app-header">
    <div class="header-title-wrap">
      <span
        v-if="currentPageTitle"
        class="header-page-title"
        >{{ currentPageTitle }}</span
      >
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

const route = useRoute()
const { user, isLoggedIn, logout } = useAuth()
const { menuList } = useMenu()
const { themeColors, currentThemeKey, applyTheme } = useTheme()

// 헤더 타이틀 제외 목록 (검색하기 등 별도 헤더를 가진 페이지)
const EXCLUDE_TITLES = ['검색하기']

// 현재 라우트에 매칭되는 메뉴명 추출
const currentPageTitle = computed(() => {
  const path = route.path
  const result = { name: '', pathLen: 0 }
  const search = (items: MenuItem[]) => {
    for (const item of items) {
      if (item.srcPath && (path === item.srcPath || path.startsWith(`${item.srcPath}/`))) {
        if (item.srcPath.length > result.pathLen) {
          result.name = item.menuName
          result.pathLen = item.srcPath.length
        }
      }
      if (item.children?.length) search(item.children)
    }
  }
  search(menuList.value)
  if (!result.name || EXCLUDE_TITLES.includes(result.name)) return ''
  return result.name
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
