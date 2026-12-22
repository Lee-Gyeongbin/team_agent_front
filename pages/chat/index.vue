<template>
  <div class="chat-page-wrap">
    <div
      class="chat-index s-center"
      :class="{ 'is-survey-mode': isSurveyMode }"
    >
      <div class="chat-index-main">
        <!-- 인사 (설문 모드에서 숨김) -->
        <h1
          v-if="!isSurveyMode"
          class="chat-home-hero"
          data-aos="fade-up"
        >
          {{ greetingText }}
        </h1>

        <!-- 채팅 입력창 (설문 진행 중 비활성화, 데이터분석 모드는 잠금 제외) -->
        <div
          class="chat-index-input-wrapper"
          :class="{ 'is-survey-locked': isSurveyMode }"
          data-aos="fade-up"
          data-aos-delay="200"
        >
          <!-- T2S 질의 가이드: 입력창과 한 카드로 묶임 (_home.scss :has 규칙) -->
          <ChatHomeQueryGuide />
          <ChatInput
            v-model="chatMessage"
            compact
          >
            <!-- 안내멘트: 컨펌 전까지 비활성
            <template #above-input>
              <ChatInputGuide />
            </template>
            -->
          </ChatInput>
        </div>

        <template v-if="!isSurveyMode">
          <!-- 대화 방식 전환 -->
          <div
            class="chat-home-mode-grp"
            role="group"
            aria-label="대화 방식"
            data-aos="fade-up"
            data-aos-delay="300"
          >
            <button
              type="button"
              class="chat-home-mode-btn"
              :class="{ 'is-active': homeMode === 'general' }"
              :aria-pressed="homeMode === 'general'"
              @click="homeMode = 'general'"
            >
              일반 대화
            </button>
            <button
              type="button"
              class="chat-home-mode-btn"
              :class="{ 'is-active': homeMode === 'agent' }"
              :aria-pressed="homeMode === 'agent'"
              @click="onClickAgentMode"
            >
              <UiIcon
                name="sparkles"
                size="16"
              />
              에이전트
            </button>
          </div>

          <!-- 일반 대화: 추천 질문 -->
          <div
            v-if="homeMode === 'general'"
            class="chat-home-sugg"
          >
            <button
              v-for="item in GENERAL_HOME_SUGGESTIONS"
              :key="item.text"
              type="button"
              class="chat-home-sugg-item"
              @click="onFillSuggestion(item.text)"
            >
              <UiIcon
                :name="item.icon ?? 'sparkles'"
                size="17"
              />
              <span class="chat-home-sugg-text">{{ item.text }}</span>
            </button>
          </div>

          <!-- 에이전트를 고른 상태: 그 에이전트 추천 질문 ('에이전트' 버튼을 다시 누르면 카드 패널) -->
          <div
            v-else-if="isAgentSuggestionMode"
            class="chat-home-sugg"
          >
            <template v-if="agentSuggestions.length">
              <div class="chat-home-sugg-title">{{ selectedChatThemeAgent?.agentNm }} 추천 질문</div>
              <button
                v-for="text in agentSuggestions"
                :key="text"
                type="button"
                class="chat-home-sugg-item"
                @click="onFillSuggestion(text)"
              >
                <UiIcon
                  name="arrow-right"
                  size="17"
                />
                <span class="chat-home-sugg-text">{{ text }}</span>
              </button>
            </template>
          </div>

          <!-- 에이전트 모드: 최근 사용 · 분류별 카드 -->
          <ChatHomeAgentPanel
            v-else
            :agents="chatIndexAgents"
            :recent-agents="recentAgents"
            :selected-agent-id="selectedChatAgentId"
            :is-loading="isLoadingChatIndexAgents"
            @select="onClickChatIndexAgent"
            @open-all="isAgentPickerOpen = true"
          />
        </template>
      </div>

      <!-- 설문 에이전트 (svcTy C + subCfg SURVEY) -->
      <ChatSurvey
        v-if="(isSurveyVisible || isGenderStepVisible) && currentSurveyConfig"
        class="chat-index-survey"
        :survey-config="currentSurveyConfig"
        :theme-icon-class-nm="selectedChatThemeAgent?.iconClassNm ?? ''"
        :theme-color-hex="selectedChatThemeAgent?.colorHex ?? ''"
        @close="handleClosePsychologySurvey"
        @submit="handleIndexSurveySubmit"
      />
      <ChatRecommendAgentCard
        v-if="isRecommendVisible && currentRecommendConfig"
        class="chat-index-survey"
        :recommend-config="currentRecommendConfig"
        :theme-icon-class-nm="selectedChatThemeAgent?.iconClassNm ?? ''"
        :theme-color-hex="selectedChatThemeAgent?.colorHex ?? ''"
        @close="handleCloseRecommendAgent"
        @submit="handleIndexRecommendSubmit"
      />
      <ChatTranslateCard
        v-if="isTranslateVisible && currentTranslateConfig"
        class="chat-index-survey"
        :translate-config="currentTranslateConfig"
        :theme-icon-class-nm="selectedChatThemeAgent?.iconClassNm ?? ''"
        :theme-color-hex="selectedChatThemeAgent?.colorHex ?? ''"
        @close="handleCloseTranslateAgent"
        @submit="handleIndexTranslateSubmit"
      />
      <ChatAutoRecommendCard
        v-if="isAutoRecommendVisible && currentAutoRecommendConfig"
        class="chat-index-survey"
        :config="currentAutoRecommendConfig"
        :theme-icon-class-nm="selectedChatThemeAgent?.iconClassNm ?? ''"
        :theme-color-hex="selectedChatThemeAgent?.colorHex ?? ''"
        @intro-complete="handleAutoRecommendIntroEnd"
      />
      <ChatNewsCurator
        v-if="isNewsCuratorVisible"
        class="chat-index-survey chat-index-news-curator"
        :config="currentCurationConfig"
        :theme-icon-class-nm="selectedChatThemeAgent?.iconClassNm ?? ''"
        :theme-color-hex="selectedChatThemeAgent?.colorHex ?? ''"
        @close="handleCloseNewsCurator"
        @submit="handleIndexNewsCuratorSubmit"
      />
      <!-- 에이전트 전체 보기 -->
      <ChatAgentPickerModal
        :is-open="isAgentPickerOpen"
        :agents="chatIndexAgents"
        :selected-agent-id="selectedChatAgentId"
        @close="isAgentPickerOpen = false"
        @select="onSelectPickerAgent"
      />
      <!-- 메일 브리핑 로그인 모달 -->
      <MailLoginModal
        :is-open="isLoginModalOpen"
        @close="closeLoginModal"
        @success="onMailLoginSuccess"
      />
      <!-- 사용 가능 기능 안내 (NOTICE_FEATURE): 안내멘트 컨펌 전까지 비활성
      <ChatFeatureNoticeModal
        :is-open="isFeatureNoticeOpen"
        :content="featureNoticeContent"
        @close="closeFeatureNotice"
        @confirm="closeFeatureNotice"
        @hide="hideFeatureNoticeForever"
      />
      -->
    </div>
    <p
      v-if="!isSurveyMode"
      class="chat-home-disclaimer"
    >
      TeamAgent는 실수할 수 있습니다. 중요한 정보는 원문을 확인하세요.
    </p>
  </div>
</template>

<script setup lang="ts">
import { parseSurveyConfigFromAgent } from '~/utils/chat/surveyUtil'
import { parseRecommendConfigFromAgent } from '~/utils/chat/recommendAgentUtil'
import { parseTranslateConfigFromAgent } from '~/utils/chat/translateAgentUtil'
import { parseCurationConfigFromAgent } from '~/utils/chat/newsCuratorUtil'
import { parseAutoRecommendConfigFromAgent } from '~/utils/chat/autoRecommendUtil'
import { UiIcon } from '@leechanyong/ispark-ui'
import { AGENT_HOME_SUGGESTIONS, GENERAL_HOME_SUGGESTIONS } from '~/utils/chat/chatHomeSuggestions'
import { useMailStore } from '~/composables/mail/useMailStore'
import { useDataQuestionGate } from '~/composables/chat/useDataQuestionGate'
// 안내멘트: 컨펌 전까지 비활성
// import { useChatFeatureNotice } from '~/composables/chat/useChatFeatureNotice'
import type { Agent } from '~/types/agent'

const { chatMessage, chatRoomList, selectChatRoomList, selectModelOptions, resetChatRoom } = useChatRooms()
const { resetGate } = useDataQuestionGate()
const {
  selectedChatAgentId,
  selectedChatThemeAgent,
  selectChatIndexAgent,
  handleResetChatPanels,
  chatIndexAgents,
  isLoadingChatIndexAgents,
  handleSelectChatIndexAgents,
  handleClosePsychologySurvey,
  isSurveyVisible,
  isGenderStepVisible,
  handleIndexSurveySubmit,
  isRecommendVisible,
  handleCloseRecommendAgent,
  handleIndexRecommendSubmit,
  isTranslateVisible,
  handleCloseTranslateAgent,
  handleIndexTranslateSubmit,
  isAutoRecommendVisible,
  handleAutoRecommendIntroEnd,
  resetAutoRecommendPanel,
  isNewsCuratorVisible,
  handleCloseNewsCurator,
  handleIndexNewsCuratorSubmit,
} = useChatStore()
const { startChatSocket, stopChatSocket } = useChatSocket()
const { user } = useAuth()
const { isLoginModalOpen, openLoginModal, closeLoginModal, checkMailAuth } = useMailStore()
const { getChatGuideByType, fetchChatGuideList } = useChatGuide()
// 안내멘트: 컨펌 전까지 비활성
// const {
//   isOpen: isFeatureNoticeOpen,
//   content: featureNoticeContent,
//   closeModal: closeFeatureNotice,
//   hideForever: hideFeatureNoticeForever,
//   initFeatureNotice,
// } = useChatFeatureNotice()
// ===== 홈 화면 상태 =====

/** 설문·추천·번역 등 에이전트 카드가 홈을 차지한 상태 */
const isSurveyMode = computed(
  () =>
    isSurveyVisible.value ||
    isGenderStepVisible.value ||
    isRecommendVisible.value ||
    isTranslateVisible.value ||
    isAutoRecommendVisible.value ||
    isNewsCuratorVisible.value,
)

/** 대화 방식 — 일반 대화 / 에이전트 */
const homeMode = ref<'general' | 'agent'>('general')

/** 에이전트 전체 보기 모달 */
const isAgentPickerOpen = ref(false)

/** 최근 사용 에이전트 최대 개수 (3열 × 2행) */
const RECENT_AGENT_LIMIT = 6

/** 채팅방 목록(최근 생성 순)에서 뽑은 최근 사용 에이전트 — 현재 사용 가능한 것만 */
const recentAgents = computed<Agent[]>(() => {
  const agentMap = new Map(chatIndexAgents.value.map((agent) => [agent.agentId, agent]))
  const rooms = [...chatRoomList.value].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  const result: Agent[] = []
  for (const room of rooms) {
    const agent = room.agentId ? agentMap.get(room.agentId) : undefined
    if (agent && !result.includes(agent)) result.push(agent)
    if (result.length >= RECENT_AGENT_LIMIT) break
  }
  return result
})

/** 에이전트를 고른 뒤 카드 패널을 다시 펼쳤는지 */
const isAgentPanelOpen = ref(false)

/** 입력창 쪽에서 에이전트를 고르면 에이전트 모드로 맞추고, 패널은 접어 추천 질문을 보여 준다 */
watch(selectedChatAgentId, (agentId) => {
  if (agentId) homeMode.value = 'agent'
  isAgentPanelOpen.value = false
})

const isAgentSuggestionMode = computed(() => !!selectedChatAgentId.value && !isAgentPanelOpen.value)
const agentSuggestions = computed(() => AGENT_HOME_SUGGESTIONS[selectedChatAgentId.value ?? ''] ?? [])

/** '에이전트' 버튼 — 에이전트를 고른 상태에서 다시 누르면 카드 패널 열기/닫기 */
const onClickAgentMode = () => {
  if (homeMode.value === 'agent' && selectedChatAgentId.value) {
    isAgentPanelOpen.value = !isAgentPanelOpen.value
    return
  }
  homeMode.value = 'agent'
}

/** 추천 질문 → 입력창에 채우고 포커스 */
const onFillSuggestion = async (text: string) => {
  chatMessage.value = text
  await nextTick()
  document.querySelector<HTMLTextAreaElement>('.chat-index textarea.inp-chat-search')?.focus()
}

/** guideTpCd '001' 인사 멘트 — 있으면 content의 {{userName}} 치환, 없으면 기존 텍스트 */
const greetingText = computed(() => {
  const greetGuide = getChatGuideByType('001').find((item) => item.enblYn === 'Y')
  if (greetGuide?.content) {
    return greetGuide.content.replace('{{userName}}', user.value?.userNm ?? '')
  }
  return (user.value?.userNm ? user.value.userNm + '님, ' : '') + '무엇부터 시작할까요?'
})

/** 카드 클릭 분기: 메일(svcTy=A)은 인증 확인 후 이동 or 로그인 모달, 그 외는 기존 에이전트 선택 */
const onClickChatIndexAgent = async (agent: Agent) => {
  if (agent.svcTy === 'A') {
    const authed = await checkMailAuth()
    if (authed) {
      await navigateTo('/mail')
    } else {
      openLoginModal()
    }
    return
  }
  void selectChatIndexAgent(agent)
}

/** 사이드바 '에이전트' 모달에서 고른 경우 → /chat?agentId=... 로 들어온다. 선택 후 쿼리는 지운다 */
const route = useRoute()
const applyAgentFromQuery = async () => {
  const agentId = String(route.query.agentId ?? '').trim()
  if (!agentId) return
  if (!chatIndexAgents.value.length) await handleSelectChatIndexAgents()
  await navigateTo({ path: '/chat', query: {} }, { replace: true })
  const agent = chatIndexAgents.value.find((a) => a.agentId === agentId)
  if (agent) await onClickChatIndexAgent(agent)
}
/** 사이드바 '새 채팅' → /chat?new=... : 입력·에이전트 선택을 비우고 일반 대화로 */
const resetHomeForNewChat = async () => {
  if (!route.query.new) return
  chatMessage.value = ''
  if (selectedChatThemeAgent.value) await selectChatIndexAgent(selectedChatThemeAgent.value)
  homeMode.value = 'general'
  isAgentPanelOpen.value = false
  await navigateTo({ path: '/chat', query: {} }, { replace: true })
}
watch(
  () => route.query.new,
  (value) => {
    if (value && isMountedChatIndex.value) void resetHomeForNewChat()
  },
)

watch(
  () => route.query.agentId,
  (agentId) => {
    if (agentId && isMountedChatIndex.value) void applyAgentFromQuery()
  },
)

/** 전체 보기 모달에서 선택 → 모달 닫고 기존 카드 클릭과 동일하게 처리 */
const onSelectPickerAgent = (agent: Agent) => {
  isAgentPickerOpen.value = false
  void onClickChatIndexAgent(agent)
}

/** 로그인 성공 → 메일 대시보드로 이동 */
const onMailLoginSuccess = async () => {
  closeLoginModal()
  await nextTick()
  await navigateTo('/mail', { replace: true })
}

const isMountedChatIndex = ref(true)
const currentSurveyConfig = computed(() => {
  const agent = selectedChatThemeAgent.value
  return agent ? parseSurveyConfigFromAgent(agent) : null
})
const currentRecommendConfig = computed(() => {
  const agent = selectedChatThemeAgent.value
  return agent ? parseRecommendConfigFromAgent(agent) : null
})
const currentTranslateConfig = computed(() => {
  const agent = selectedChatThemeAgent.value
  return agent ? parseTranslateConfigFromAgent(agent) : null
})
const currentCurationConfig = computed(() => {
  const agent = selectedChatThemeAgent.value
  return agent ? parseCurationConfigFromAgent(agent) : null
})
const currentAutoRecommendConfig = computed(() => {
  const agent = selectedChatThemeAgent.value
  return agent ? parseAutoRecommendConfigFromAgent(agent) : null
})

onMounted(async () => {
  // 시각화 패널에서 나와 다시 일반 채팅으로 들어올 때 이전 tableData가 남지 않게 초기화
  handleResetChatPanels()
  resetGate()
  // 다른 메뉴 갔다 돌아올 때 설문 / 에이전트 선택 상태 초기화
  handleClosePsychologySurvey()
  handleCloseRecommendAgent()
  handleCloseTranslateAgent()
  handleCloseNewsCurator()
  resetAutoRecommendPanel()
  // 인덱스 진입 시점에 즉시 채팅방 상태를 초기화해
  // 비동기 로딩 완료 시점의 늦은 reset으로 인한 레이스를 방지한다.
  resetChatRoom()
  // 챗봇 가이드 최신화 — chat-guide 설정 수정 후 재진입 시 반영
  await Promise.all([selectChatRoomList(), handleSelectChatIndexAgents(), selectModelOptions(), fetchChatGuideList()])
  // /chat에서 /chat/[id]로 이미 이동한 뒤 비동기 완료 시 reset이 늦게 실행되어
  // 방금 생성한 방의 로컬 메시지가 지워지는 레이스 컨디션을 방지한다.
  if (!isMountedChatIndex.value) return
  // NOTICE_FEATURE 모달: 안내멘트 컨펌 전까지 비활성
  // initFeatureNotice()
  // 채팅소켓 시작
  startChatSocket()
  // 사이드바에서 에이전트를 고르고 들어온 경우 / 새 채팅으로 들어온 경우
  await applyAgentFromQuery()
  await resetHomeForNewChat()
})

onUnmounted(() => {
  isMountedChatIndex.value = false
})

onBeforeRouteLeave((to) => {
  if (!String(to.path).startsWith('/chat')) {
    stopChatSocket()
  }
})
</script>

<style lang="scss" scoped>
.chat-index-main {
  position: relative;
  width: 100%;

  :deep(.dq-guide) {
    top: 8px;
  }
}

.chat-index-input-wrapper {
  position: relative;
}

.chat-index:not(.is-survey-mode) {
  .chat-index-main {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  // 입력창 바로 아래 대화 방식 버튼 (간격은 .chat-home-mode-grp margin-top)
  .chat-index-input-wrapper {
    margin-bottom: 0;
  }
}

// 설문 모드: 카드 상단 · 채팅 입력창 뷰포트 하단 고정
.chat-index.is-survey-mode {
  justify-content: flex-start;
  padding-top: $spacing-lg;
  min-height: calc(100vh - #{$header-height});
  gap: $spacing-md;

  .chat-index-main {
    order: 2;
    width: 100%;
    margin-top: 0;
    flex-shrink: 0;
  }

  .chat-index-input-wrapper {
    margin-top: 0;
    margin-bottom: $spacing-md;
    flex-shrink: 0;
    width: 100%;
  }
}

// 설문 컴포넌트: 남은 세로 공간을 모두 차지, 입력창과 간격 확보
.chat-index-survey {
  order: 1;
  flex: 0 0 auto;
  height: min(640px, calc(100vh - #{$header-height} - 180px));
  max-height: min(640px, calc(100vh - #{$header-height} - 180px));
  min-height: 0;
  min-width: 0;
  width: 100%;
  max-width: 760px;
  align-self: stretch;
  margin-bottom: 0;
  overflow: hidden;
}

/** 뉴스픽 분야 선택 — 콘텐츠 높이만큼만 (하단 여백 방지) */
.chat-index-news-curator {
  flex: 0 1 auto;
}

// 설문 진행 중 입력창 비활성화
.chat-index-input-wrapper.is-survey-locked {
  pointer-events: none;
  opacity: 0.45;
  user-select: none;
}
</style>
