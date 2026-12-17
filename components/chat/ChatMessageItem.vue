<template>
  <div
    v-if="!isAutoRecommendAnswer && !isRecommendAgentAnswer"
    ref="messageRootRef"
    class="chat-message-item"
    :class="[
      message.type === 'answer' ||
      message.type === 'dataQuestionClarification' ||
      message.type === 'recommend' ||
      message.type === 'translation' ||
      message.type === 'news'
        ? 'role-news'
        : message.type === 'autoRecommend'
          ? 'role-auto-recommend'
          : message.type === 'survey'
            ? 'role-survey'
            : 'role-user',
    ]"
  >
    <!-- assistant 메시지 -->
    <template v-if="message.type === 'answer'">
      <div
        class="avatar"
        :class="{ 'is-streaming': message.isStreaming }"
      >
        <i class="icon-bot size-24"></i>
      </div>
      <div class="message-body">
        <div
          v-if="message.isStreaming && !message.rContent"
          class="message-loading"
        >
          <i
            v-if="message.streamingStatusCode === 'searching_web'"
            class="icon-globe size-16 message-loading__icon"
          />
          <span class="message-loading__label">{{ message.streamingStatus || '답변 생성 중' }}</span>
          <div class="message-loading__dots">
            <span class="message-loading__dot" />
            <span class="message-loading__dot" />
            <span class="message-loading__dot" />
          </div>
        </div>
        <template v-else>
          <!-- AUTO_RECOMMEND 답변 JSON 원문은 숨기고 카드 컴포넌트에서만 노출 -->
          <div
            v-if="isAutoRecommendAnswer"
            class="message-content"
          />
          <!-- eslint-disable vue/no-v-html — toHtmlContent 내 안전 처리 적용 -->
          <!-- SURVEY(showRadarChart): 마커 발견 → 섹션1~3 / 차트 슬롯 / 섹션4~7 분리 렌더 -->
          <template v-else-if="isSurveyRadarAnswer && markerFound">
            <div
              class="message-content markdown-body"
              @click="onMarkdownClick"
              v-html="beforeChartHtml"
            />
            <!-- 차트 슬롯: 로딩 스피너 → 차트 컴포넌트 (퍼블리싱 후 연결) -->
            <div
              v-if="radarChartLoading"
              class="pexels-loading"
            >
              <div class="pexels-loading__spinner" />
            </div>
            <div
              v-else-if="radarChartData"
              class="chat-psychology-radar-block"
            >
              <div class="chat-psychology-radar-chart">
                <UiChart
                  type="radar"
                  :config="psychologyRadarChartConfig"
                />
              </div>
              <div class="chat-psychology-radar-metrics">
                <StressScoreGrid
                  :items="psychologyStressItems"
                  :core-areas-text="radarChartData.coreAreasSummary"
                  :risk-summary="radarChartData.riskSummary"
                  :risk-color="radarChartData.riskColor"
                />
              </div>
            </div>
            <div
              class="message-content markdown-body"
              @click="onMarkdownClick"
              v-html="afterChartHtml"
            />
          </template>
          <div
            v-else
            class="message-content markdown-body"
            @click="onMarkdownClick"
            v-html="renderedHtml"
          />
          <div
            v-if="message.generatedFiles?.length"
            class="message-generated-files"
          >
            <ul class="generated-file-list">
              <li
                v-for="(file, idx) in message.generatedFiles"
                :key="`${getGeneratedFileKey(file)}-${idx}`"
                class="chat-attachment-item generated-file-item"
                :class="{
                  'is-expired': !isShare && isGeneratedFileExpired(file),
                  'is-clickable': isGeneratedFileDownloadable(file),
                  'is-loading': downloadingGeneratedFileKey === getGeneratedFileKey(file),
                }"
                :role="isGeneratedFileDownloadable(file) ? 'button' : undefined"
                :tabindex="isGeneratedFileDownloadable(file) ? 0 : undefined"
                :title="isGeneratedFileDownloadable(file) ? '클릭하면 다운로드됩니다' : undefined"
                @click="isGeneratedFileDownloadable(file) && onDownloadGeneratedFile(file)"
                @keydown.enter="isGeneratedFileDownloadable(file) && onDownloadGeneratedFile(file)"
              >
                <i :class="['icon', 'size-24', 'generated-file-icon', getChatFileIconClass(file.fileName)]" />
                <p
                  class="generated-file-name"
                  :title="file.fileName"
                >
                  <span class="generated-file-name-base">{{ getGeneratedFileBaseName(file.fileName) }}</span>
                  <span class="generated-file-name-ext">{{ getGeneratedFileExtSuffix(file.fileName) }}</span>
                </p>
                <span
                  v-if="getGeneratedFileMetaText(file)"
                  class="generated-file-meta"
                >
                  {{ getGeneratedFileMetaText(file) }}
                </span>
                <UiBadge
                  v-if="isShare || isGeneratedFileExpired(file)"
                  variant="default"
                  size="sm"
                >
                  {{ isShare ? '공유되지 않음' : '만료됨' }}
                </UiBadge>
                <UiIcon
                  v-else
                  class="generated-file-download"
                  name="download"
                  size="18"
                />
              </li>
            </ul>
          </div>
          <!-- 파일 출처: 칩 한 줄 (3차 오픈 목업 .src) -->
          <div
            v-if="fileSources.length"
            class="message-file-sources"
          >
            <span
              v-for="(src, idx) in fileSources"
              :key="getSourceKey(src, idx)"
              class="message-file-source"
              :title="getSourceLabel(src)"
            >
              <UiIcon
                name="file"
                size="14"
              />
              <span class="message-file-source-name">{{ getSourceLabel(src) }}</span>
            </span>
          </div>
          <!-- 웹 출처: 카드 그리드 + 모두 보기 (3차 오픈 목업 .web-sources) -->
          <div
            v-if="webSources.length"
            class="message-web-sources"
          >
            <div class="message-web-sources-head">
              <UiIcon
                name="globe"
                size="15"
              />
              출처 <b>{{ webSources.length }}</b>
              <button
                v-if="hasMoreWebSources"
                type="button"
                class="message-web-sources-more"
                :class="{ 'is-open': isWebSourcesOpen }"
                @click="toggleWebSources"
              >
                {{ isWebSourcesOpen ? '접기' : '모두 보기' }}
                <UiIcon
                  name="chevron-down"
                  size="13"
                />
              </button>
            </div>
            <div
              v-if="!isWebSourcesOpen"
              class="message-web-sources-grid"
            >
              <a
                v-for="(src, idx) in webSourceCards"
                :key="getSourceKey(src, idx)"
                class="message-web-source-card"
                :href="src.url"
                target="_blank"
                rel="noopener noreferrer"
                :title="getSourceLabel(src)"
              >
                <span class="message-web-source-fav">{{ getSourceFavText(src) }}</span>
                <span class="message-web-source-title">{{ getSourceLabel(src) }}</span>
                <span class="message-web-source-domain">{{ getSourceDomain(src) }}</span>
              </a>
              <button
                v-if="hasMoreWebSources"
                type="button"
                class="message-web-source-card is-more"
                @click="toggleWebSources"
              >
                <span class="message-web-source-favs">
                  <span
                    v-for="(src, idx) in webSources.slice(WEB_SOURCE_CARD_COUNT, WEB_SOURCE_CARD_COUNT + 4)"
                    :key="getSourceKey(src, idx)"
                    class="message-web-source-fav"
                    >{{ getSourceFavText(src) }}</span
                  >
                </span>
                <span class="message-web-source-title"
                  >+{{ webSources.length - WEB_SOURCE_CARD_COUNT }}개 출처 더 보기</span
                >
              </button>
            </div>
            <ol
              v-else
              class="message-web-sources-list"
            >
              <li
                v-for="(src, idx) in webSources"
                :key="getSourceKey(src, idx)"
              >
                <a
                  :href="src.url"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span class="message-web-source-fav">{{ getSourceFavText(src) }}</span>
                  <span class="message-web-source-title">{{ getSourceLabel(src) }}</span>
                  <span class="message-web-source-domain">{{ getSourceDomain(src) }}</span>
                </a>
              </li>
            </ol>
          </div>
        </template>
        <!-- 액션 + 패널 버튼 (한 줄) -->
        <div
          v-if="shouldShowMessageFooter"
          class="message-footer"
        >
          <!-- 라이브러리 카테고리: Actions는 value만 알 수 있어 logId는 여기서 묶어 상위로 전달 -->
          <ChatMessageActions
            :chat-log-reaction="message.chatLogReaction"
            :knowledge-list="knowledgeList"
            :is-share="isShare"
            :show-mtlcare-request="isSurveyRadarAnswer && markerFound && !!radarChartData"
            :mtlcare-requesting="mtlcareRequesting"
            @on-copy="emit('on-copy', message.logId)"
            @on-like="emit('on-like', message.logId)"
            @on-dislike="emit('on-dislike', message.logId)"
            @on-regenerate="emit('on-regenerate', message.logId)"
            @on-select-category="onSelectCategory"
            @on-mtlcare-request="onRequestMtlcareInterview"
          />
          <div
            v-if="isTranslateResultAnswer"
            class="message-translate-download"
          >
            <UiSelect
              v-model="translateDownloadFormat"
              :options="translateDownloadFormatOptions"
            />
            <!-- 3차 오픈 목업 .tool-btn -->
            <button
              type="button"
              class="message-tool-btn"
              @click="onDownloadTranslationResult"
            >
              <UiIcon
                name="download"
                size="14"
              />
              다운로드
            </button>
          </div>
          <div
            v-if="message.hasSource || message.hasVisualization || message.hasReport"
            class="message-panel-buttons"
          >
            <UiButton
              v-show="message.hasSource"
              variant="primary-dark"
              @click="emit('on-view-source', message.logId)"
            >
              원본보기
              <template #icon-right>
                <i class="icon-arrow-right size-20"></i>
              </template>
            </UiButton>
            <UiButton
              v-show="message.hasVisualization"
              variant="primary-dark"
              @click="emit('on-view-visualization', message.logId)"
            >
              차트 보기
              <template #icon-right>
                <i class="icon-arrow-right size-20"></i>
              </template>
            </UiButton>
            <UiButton
              v-show="message.hasReport"
              variant="primary-dark"
              @click="emit('on-view-report', message.logId)"
            >
              리포트 보기
              <template #icon-right>
                <i class="icon-arrow-right size-20"></i>
              </template>
            </UiButton>
          </div>
        </div>
      </div>
    </template>

    <!-- 데이터 질의 검증 보완 카드 (로그 미저장 미리보기) -->
    <template v-else-if="message.type === 'dataQuestionClarification' && message.dataQuestionDiagnosis">
      <div class="avatar">
        <i class="icon-bot size-24"></i>
      </div>
      <div class="message-body">
        <DataQuestionClarificationCard
          :diagnosis="message.dataQuestionDiagnosis"
          :original-question="message.dataQuestionOriginalQuestion ?? ''"
          :selections="clarificationSelections"
          :theme-icon-class-nm="themeAgent?.iconClassNm ?? ''"
          :theme-color-hex="themeAgent?.colorHex ?? ''"
          @select-option="applyClarificationSelection"
          @submit-question="submitClarifiedQuestion"
          @retry-question="retryClarifiedQuestion"
        />
      </div>
    </template>

    <!-- user 메시지 -->
    <template v-else-if="message.type === 'question'">
      <div class="message-body">
        <div
          v-if="message.attachments?.length || message.qContent?.trim()"
          class="message-user-block"
        >
          <!-- 공유 또는 타인 첨부(createUserId ≠ 본인): 패널·미리보기 대신 안내 한 줄 -->
          <div
            v-if="showAttachmentSummaryIndicator"
            class="message-user-attach-share-indicator"
          >
            <i
              class="icon-folder-close size-20"
              aria-hidden="true"
            />
            <span>파일 업로드됨</span>
          </div>
          <ChatQuestionAttachments
            v-else-if="message.attachments?.length"
            :attachments="message.attachments"
            :is-share="isShare"
          />
          <div
            v-if="message.qContent?.trim()"
            class="message-content"
          >
            {{ message.qContent }}
          </div>
        </div>
      </div>
    </template>

    <!-- 설문 메시지 (svcTy C + subCfg SURVEY) -->
    <template v-else-if="message.type === 'survey'">
      <ChatSurvey
        v-if="messageSurveyConfig"
        :survey-config="messageSurveyConfig"
        :readonly="message.surveySubmitted === true"
        :initial-answers="message.surveyAnswers"
        :theme-icon-class-nm="themeAgent?.iconClassNm ?? ''"
        :theme-color-hex="themeAgent?.colorHex ?? ''"
        @close="emit('on-survey-close', message.logId)"
        @submit="emit('on-survey-submit', message.logId)"
      />
    </template>

    <!-- 점심·밈·뉴스 에이전트 카드 (answer 행은 숨김 → 지식창고 푸터는 카드 하단 공통) -->
    <template v-else-if="isAgentCardMessage">
      <div
        class="avatar"
        :class="{ 'is-streaming': isAgentCardAvatarStreaming }"
      >
        <i class="icon-bot size-24"></i>
      </div>
      <div class="message-body">
        <ChatRecommendAgentCard
          v-if="message.type === 'recommend' && messageRecommendConfig"
          :recommend-config="messageRecommendConfig"
          :readonly="message.recommendSubmitted === true"
          :display-mode="recommendCardDisplayMode"
          :initial-payload="
            isRecommendFormCard && message.recommendSubmitted ? message.recommendFormPayload : undefined
          "
          :recommendations="!isRecommendFormCard ? resolvedRecommendations : []"
          :is-recommendations-pending="!isRecommendFormCard && isRecommendationsPending"
          :is-recommendation-response-streaming="!isRecommendFormCard && isRecommendationResponseStreaming"
          :enrichment-cache-key="recommendImageEnrichmentCacheKeyForFetch"
          :enrichment-r-content="recommendEnrichmentRContent"
          :theme-icon-class-nm="themeAgent?.iconClassNm ?? ''"
          :theme-color-hex="themeAgent?.colorHex ?? ''"
          :enable-retry="!isShare && message.recommendCardRole === 'result'"
          :retry-disabled="isRecommendRetryDisabled"
          @submit="emit('on-submit-recommend-card', message.logId, $event)"
          @close="emit('on-recommend-card-close', message.logId)"
          @retry="emit('on-recommend-card-retry', message.logId)"
          @enriched="onRecommendationsEnriched"
        />
        <ChatTranslateCard
          v-else-if="message.type === 'translation' && messageTranslateConfig"
          :translate-config="messageTranslateConfig"
          :readonly="message.translateSubmitted === true"
          :initial-payload="message.translateFormPayload"
          :theme-icon-class-nm="themeAgent?.iconClassNm ?? ''"
          :theme-color-hex="themeAgent?.colorHex ?? ''"
          @submit="emit('on-submit-translate-card', message.logId, $event)"
          @close="emit('on-translate-card-close', message.logId)"
        />
        <ChatAutoRecommendCard
          v-else-if="message.type === 'autoRecommend'"
          :readonly="isShare || message.autoRecommendSubmitted === true"
          :request-delivered="message.autoRecommendSubmitted === true"
          :items="resolvedAutoRecommendItems"
          :config="messageAutoRecommendConfig"
          :is-answer-streaming="isAutoRecommendAnswerStreaming"
          :theme-icon-class-nm="themeAgent?.iconClassNm ?? ''"
          :theme-color-hex="themeAgent?.colorHex ?? ''"
          @intro-complete="emit('on-auto-recommend-intro-complete', message.logId)"
        />
        <ChatNewsCurator
          v-else-if="message.type === 'news'"
          :readonly="isShare || message.newsSubmitted === true"
          :news-is-new="newsCardIsNew"
          :news-reselect="newsCardReselect"
          :locked-selected-categories="message.newsSelectedCategories ?? []"
          :news-items="resolvedNewsCuratorItemsForNewsCard"
          :enable-reselect="!isShare"
          :reselect-disabled="isNewsReselectDisabled"
          :is-answer-streaming="isLinkedAgentCardAnswerStreaming"
          :theme-icon-class-nm="themeAgent?.iconClassNm ?? ''"
          :theme-color-hex="themeAgent?.colorHex ?? ''"
          @intro-complete="emit('on-news-intro-complete', message.logId)"
          @close="emit('on-news-card-close', message.logId)"
          @submit="(categories, options) => emit('on-submit-news-card', message.logId, categories, options)"
          @reselect-categories="emit('on-news-card-reselect', message.logId)"
        />
        <div
          v-if="shouldShowAgentCardKnowledgeFooter"
          class="message-footer"
        >
          <ChatMessageActions
            :chat-log-reaction="knowledgeActionsReaction"
            :knowledge-list="knowledgeList"
            :is-share="isShare"
            @on-copy="emit('on-copy', knowledgeActionsLogId)"
            @on-like="emit('on-like', knowledgeActionsLogId)"
            @on-dislike="emit('on-dislike', knowledgeActionsLogId)"
            @on-regenerate="emit('on-regenerate', knowledgeActionsLogId)"
            @on-select-category="onSelectCategory"
          />
        </div>
      </div>
    </template>
  </div>

  <ChatAttachmentPreviewModal
    :is-open="!!imagePreview"
    chat-file-id=""
    :file-name="imagePreview?.title ?? '이미지'"
    :mime-type="imagePreview?.mimeType ?? 'image/png'"
    :local-preview-url="imagePreview?.src"
    :is-share="isShare"
    @update:is-open="onImagePreviewOpenChange"
  />

  <MtlcareRequestModal
    v-if="isMtlcareModalOpen"
    :is-open="isMtlcareModalOpen"
    :result-id="mtlcareResultId"
    @close="isMtlcareModalOpen = false"
  />
</template>

<script setup lang="ts">
import { UiIcon } from '@leechanyong/ispark-ui'
import type {
  ChatGeneratedFile,
  ChatGroundingSourceItem,
  ChatMessage,
  KnowledgeItem,
  NewsCuratorItem,
  RecommendFormPayload,
  RecommendResultItem,
  TranslateFormPayload,
} from '~/types/chat'
import type { StressScoreItem } from '~/types/stress'
import { replaceHtmlCodeBlocksWithLoading, toHtmlContent } from '~/utils/chat/htmlUtil'
import type { Agent, RecommendAgentConfig, TranslateAgentConfig } from '~/types/agent'
import {
  fetchAndInjectPexelsImages,
  extractKeywordSection,
  hasImageKeywordLines,
  removeKeywordLines,
  PEXELS_LOADING_HTML,
  extractAiImageMarkerSection,
  extractSections1to4,
  fetchPsychologyRadarChartData,
  getRadarChartCache,
  setRadarChartCache,
  schedulePsychologyRadarUiInjection,
  buildStressItemsFromRadarChartData,
  buildPsychologyRadarUiChartConfig,
  usePsychologySurvey,
  parseSurveyAnswersFromPrompt,
  type RadarChartData,
} from '~/utils/chat/surveyUtil'
import {
  isAutoRecommendPipelineAnswer,
  parseAutoRecommendConfigFromAgent,
  parseAutoRecommendJsonArray,
  resolveAutoRecommendConfigByAgentId,
  type AutoRecommendItem,
} from '~/utils/chat/autoRecommendUtil'
import {
  parseRecommendConfigFromAgent,
  resolveRecommendConfigByAgentId,
  parseRecommendJsonArray,
  normalizeRecommendResultItems,
  findLinkedRecommendAnswerMessage,
  getRecommendImageEnrichmentCacheKey,
  migrateRecommendMessagesForAnswerLogId,
  syncRecommendResultFromAnswer,
  isRecommendPipelineAnswer,
} from '~/utils/chat/recommendAgentUtil'
import {
  parseTranslateConfigFromAgent,
  resolveTranslateConfigByAgentId,
  isTranslateTextResultAnswer,
  downloadTranslationResult,
} from '~/utils/chat/translateAgentUtil'
import { findLinkedNewsCuratorAnswer, resolveNewsCuratorItemsForCard } from '~/utils/chat/newsCuratorUtil'
import { attachmentsRequireSummaryIndicator, getChatFileIconClass } from '~/utils/chat/chatAttachmentDisplayUtil'
import {
  downloadGeneratedFile,
  getGeneratedFileBaseName,
  getGeneratedFileExtSuffix,
  getGeneratedFileMeta,
  isGeneratedFileExpired,
} from '~/utils/chat/generatedFileUtil'
import {
  parseSurveyConfigFromAgent,
  resolveSurveyConfigByAgentId,
  setActiveSurveyConfig,
  isSurveyPexelsAgentById,
  isSurveyRadarAgentById,
} from '~/utils/chat/surveyUtil'

import { useChatMessages } from '~/composables/chat/useChatMessages'
import { useDataQuestionGate } from '~/composables/chat/useDataQuestionGate'
import { useMtlcareStore } from '~/composables/mtlcare/useMtlcareStore'

const { messages: allMessages } = useChatMessages()
const { clarificationSelections, applyClarificationSelection, submitClarifiedQuestion, retryClarifiedQuestion } =
  useDataQuestionGate()
const { handleSaveResult } = useMtlcareStore()
const { chatIndexAgents, selectedChatThemeAgent } = useChatStore()
const { surveyGender } = usePsychologySurvey()
const { user } = useAuth()

const isSurveyRadarAgent = (agentId: string) => isSurveyRadarAgentById(agentId, chatIndexAgents.value)
const isSurveyPexelsAgent = (agentId: string) => isSurveyPexelsAgentById(agentId, chatIndexAgents.value)
interface Props {
  message: ChatMessage
  knowledgeList?: KnowledgeItem[]
  isShare?: boolean
  /** 파일 공유 여부 — Y: 첨부 뷰어 표시, N: '파일 업로드됨' 안내 표시 */
  fileShareYn?: 'Y' | 'N'
}

const props = withDefaults(defineProps<Props>(), {
  knowledgeList: undefined,
  isShare: false,
  fileShareYn: 'N',
})

const showAttachmentSummaryIndicator = computed(() =>
  attachmentsRequireSummaryIndicator(props.message.attachments, {
    isSharePage: props.isShare,
    fileShareYn: props.fileShareYn,
    currentUserId: user.value?.userId,
  }),
)

const emit = defineEmits<{
  'on-copy': [id: string]
  'on-like': [id: string]
  'on-dislike': [id: string]
  'on-regenerate': [id: string]
  /** [답변 logId, categoryId, categoryNm] */
  'on-select-category': [id: string, categoryValue: string, categoryNm: string]
  'on-view-source': [id: string]
  'on-view-visualization': [id: string]
  'on-view-report': [id: string]
  'on-submit-recommend-card': [logId: string, payload: RecommendFormPayload]
  'on-recommend-card-close': [logId: string]
  'on-recommend-card-retry': [logId: string]
  'on-submit-translate-card': [logId: string, payload: TranslateFormPayload]
  'on-translate-card-close': [logId: string]
  'on-survey-submit': [logId: string]
  'on-survey-close': [logId: string]
  'on-auto-recommend-intro-complete': [logId: string]
  'on-submit-news-card': [logId: string, categories: string[], options?: { isNew?: boolean }]
  'on-news-card-close': [logId: string]
  'on-news-card-reselect': [logId: string]
  'on-news-intro-complete': [logId: string]
}>()

// ── 공통 ──────────────────────────────────────────────────────────────────
const renderedHtml = ref('')
const imagePreview = ref<{ src: string; title: string; mimeType: string } | null>(null)
const messageRootRef = ref<HTMLElement | null>(null)
const HTML_PREVIEW_BLOCK_SELECTOR = '.html-preview-block'
const HTML_PREVIEW_MENU_SELECTOR = '.html-preview-menu'
const HTML_PREVIEW_IFRAME_SELECTOR = '.html-preview-content'
const HTML_PREVIEW_COPY_ACTION = 'copy-html-code'
const HTML_PREVIEW_DOWNLOAD_ACTION = 'download-html-file'

const onImagePreviewOpenChange = (open: boolean) => {
  if (!open) imagePreview.value = null
}

const closeHtmlPreviewMenus = (scope?: ParentNode | null) => {
  const root = scope ?? document
  root.querySelectorAll<HTMLElement>(`${HTML_PREVIEW_MENU_SELECTOR}.is-open`).forEach((menu) => {
    menu.classList.remove('is-open')
  })
}

const decodeHtmlPreviewCode = (encodedHtml: string) => {
  try {
    return decodeURIComponent(encodedHtml)
  } catch {
    return ''
  }
}

const getHtmlPreviewCodeFromTarget = (target: HTMLElement) => {
  const previewBlock = target.closest<HTMLElement>(HTML_PREVIEW_BLOCK_SELECTOR)
  if (!previewBlock) return ''
  return decodeHtmlPreviewCode(String(previewBlock.dataset.htmlCode ?? ''))
}

// 미리보기 iframe에 원본 HTML을 srcdoc로 주입 (sanitize 단계에서 srcdoc가 제거되므로 렌더 후 주입)
// - 이 컴포넌트(메시지 1건) 루트로 범위 한정 → 문서 전체 스캔 방지
// - data-hydrated 플래그로 이미 주입된 iframe은 디코드 없이 즉시 skip
const hydrateHtmlPreviewIframes = () => {
  const root = messageRootRef.value
  if (!root) return
  root.querySelectorAll<HTMLIFrameElement>(HTML_PREVIEW_IFRAME_SELECTOR).forEach((iframe) => {
    if (iframe.dataset.hydrated === '1') return
    const previewBlock = iframe.closest<HTMLElement>(HTML_PREVIEW_BLOCK_SELECTOR)
    if (!previewBlock) return
    const rawHtml = decodeHtmlPreviewCode(String(previewBlock.dataset.htmlCode ?? ''))
    if (!rawHtml) return
    iframe.srcdoc = rawHtml
    iframe.dataset.hydrated = '1'
  })
}

const copyHtmlPreviewCode = async (target: HTMLElement) => {
  const rawHtml = getHtmlPreviewCodeFromTarget(target)
  if (!rawHtml) {
    openToast({ message: '복사할 HTML 코드가 없습니다.', type: 'warning' })
    return
  }
  try {
    await navigator.clipboard.writeText(rawHtml)
    openToast({ message: 'HTML 코드가 복사되었습니다.', type: 'success' })
  } catch {
    openToast({ message: 'HTML 코드 복사에 실패했습니다.', type: 'error' })
  }
}

const downloadHtmlPreviewCode = (target: HTMLElement) => {
  const rawHtml = getHtmlPreviewCodeFromTarget(target)
  if (!rawHtml) {
    openToast({ message: '다운로드할 HTML 코드가 없습니다.', type: 'warning' })
    return
  }

  const blob = new Blob([rawHtml], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const stamp = new Date()
    .toISOString()
    .replace(/[-:.TZ]/g, '')
    .slice(0, 14)
  link.href = url
  link.download = `preview-${stamp}.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  openToast({ message: 'HTML 파일을 다운로드했습니다.', type: 'success' })
}

const onDocumentClickForHtmlPreview = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null
  if (target?.closest(HTML_PREVIEW_BLOCK_SELECTOR)) return
  closeHtmlPreviewMenus()
}

const onMarkdownClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  const actionTarget = target.closest<HTMLElement>('[data-action]')
  const action = String(actionTarget?.dataset.action ?? '')

  if (actionTarget && action) {
    if (action === 'toggle-html-preview-menu') {
      e.preventDefault()
      e.stopPropagation()
      const previewBlock = actionTarget.closest<HTMLElement>(HTML_PREVIEW_BLOCK_SELECTOR)
      const menu = previewBlock?.querySelector<HTMLElement>(HTML_PREVIEW_MENU_SELECTOR)
      if (menu) {
        const willOpen = !menu.classList.contains('is-open')
        closeHtmlPreviewMenus(previewBlock?.closest('.message-content') ?? document)
        if (willOpen) menu.classList.add('is-open')
      }
      return
    }

    if (action === HTML_PREVIEW_COPY_ACTION) {
      e.preventDefault()
      e.stopPropagation()
      void copyHtmlPreviewCode(actionTarget)
      closeHtmlPreviewMenus(actionTarget.closest('.message-content'))
      return
    }

    if (action === HTML_PREVIEW_DOWNLOAD_ACTION) {
      e.preventDefault()
      e.stopPropagation()
      downloadHtmlPreviewCode(actionTarget)
      closeHtmlPreviewMenus(actionTarget.closest('.message-content'))
      return
    }
  }

  closeHtmlPreviewMenus(target.closest('.message-content'))
  if (target.tagName !== 'IMG') return
  const img = target as HTMLImageElement
  let src = ''
  if (img.classList.contains('pexels-img')) {
    src = img.dataset.full ?? img.src
  } else if (img.src.startsWith('data:image/')) {
    src = img.src
  }
  if (!src) return
  const mimeMatch = src.match(/^data:(image\/[a-z0-9+.+-]+);/i)
  imagePreview.value = {
    src,
    title: img.alt?.trim() || '이미지',
    mimeType: mimeMatch?.[1] ?? 'image/png',
  }
}

const renderMarkdownHtml = (value: string) => {
  const normalized = props.message.isStreaming ? replaceHtmlCodeBlocksWithLoading(value) : value
  return toHtmlContent(normalized)
}

// ── SURVEY(showRadarChart) 렌더 상태 ────────────────────────────────────────────────────
/** [방사형그래프] 마커 발견 여부 — 템플릿 분기 조건 */
const markerFound = ref(false)
/** 마커 이전 구간 HTML (섹션 1~3) */
const beforeChartHtml = ref('')
/** 마커 이후 구간 HTML (섹션 4~7, Pexels 포함) */
const afterChartHtml = ref('')
/** 차트 API 요청 중 여부 — 스트리밍 시작부터 응답 완료까지 true */
const radarChartLoading = ref(false)
/**
 * 차트 컴포넌트 주입 데이터
 * — API 응답 후 채워짐, 차트 컴포넌트 퍼블리싱 후 템플릿에서 바인딩
 */
const radarChartData = ref<RadarChartData | null>(null)

// ── 멘탈케어 면담 요청 ──────────────────────────────────────────────────────
const mtlcareRequesting = ref(false)
const isMtlcareModalOpen = ref(false)
const mtlcareResultId = ref<string | null>(null)

const onRequestMtlcareInterview = async () => {
  if (!radarChartData.value) return
  mtlcareRequesting.value = true
  try {
    const resultId = await handleSaveResult(radarChartData.value)
    if (!resultId) {
      openToast({ message: '진단 결과 저장에 실패했습니다.', type: 'warning' })
      return
    }
    mtlcareResultId.value = resultId
    isMtlcareModalOpen.value = true
  } finally {
    mtlcareRequesting.value = false
  }
}

/** guide/ui-chart Radar + StressScoreGrid 동일 구성 — 성별별 PDF 23p 영역별 참고치로 단계 판정 */
const psychologyStressItems = computed<StressScoreItem[]>(() =>
  radarChartData.value ? buildStressItemsFromRadarChartData(radarChartData.value, surveyGender.value) : [],
)

const psychologyRadarChartConfig = computed<Record<string, unknown>>(() =>
  radarChartData.value ? buildPsychologyRadarUiChartConfig(radarChartData.value, surveyGender.value) : {},
)

let pexelsFetchDone = false
let pexelsOnlyFetchDone = false
let radarChartFetchDone = false

/** F5 직후 chatIndexAgents 미로드 → 이후 재처리 트리거용 */
let lastSurveyAnswerGateKey = ''

const resetSurveyAnswerRenderState = () => {
  markerFound.value = false
  beforeChartHtml.value = ''
  afterChartHtml.value = ''
  radarChartLoading.value = false
  radarChartData.value = null
  pexelsFetchDone = false
  pexelsOnlyFetchDone = false
  radarChartFetchDone = false
  cancelPsychologyRadarUiInjection?.()
  cancelPsychologyRadarUiInjection = null
}

/** showPexelsRecoveryImages 전용 — 방사형 차트 없이 전체 응답에서 Pexels 주입 */
const injectPexelsIntoRenderedHtml = (raw: string, logId: string) => {
  if (!hasImageKeywordLines(raw)) {
    renderedHtml.value = renderMarkdownHtml(raw)
    return
  }

  const { beforeText, afterText } = extractKeywordSection(raw)
  renderedHtml.value = renderMarkdownHtml(beforeText) + PEXELS_LOADING_HTML + renderMarkdownHtml(afterText)
  fetchAndInjectPexelsImages(raw, logId).then(({ beforeText: bt, afterText: at, gridHtml }) => {
    if (!isMessageItemAlive || props.message.logId !== logId) return
    renderedHtml.value = renderMarkdownHtml(bt) + gridHtml + renderMarkdownHtml(at)
  })
}

/** answer 행에 surveyAnswers가 없을 때(로그 재조회 등) 연결 question·survey 메시지에서 복원 */
const resolveSurveyAnswersForRadar = (): Record<number, number> => {
  const direct = props.message.surveyAnswers
  if (direct && Object.keys(direct).length > 0) return direct

  const surveyMsg = allMessages.value.find(
    (m) => m.type === 'survey' && m.surveySubmitted && (!props.message.agentId || m.agentId === props.message.agentId),
  )
  if (surveyMsg?.surveyAnswers && Object.keys(surveyMsg.surveyAnswers).length > 0) {
    return surveyMsg.surveyAnswers
  }

  const questionMsg = allMessages.value.find((m) => {
    if (m.type !== 'question') return false
    if (props.message.agentId && m.agentId && m.agentId !== props.message.agentId) return false
    return Object.keys(parseSurveyAnswersFromPrompt(m.qContent ?? '')).length > 0
  })
  if (questionMsg) return parseSurveyAnswersFromPrompt(questionMsg.qContent ?? '')

  return {}
}

/** 캐시 주입 타이머 취소용 */
let cancelPsychologyRadarUiInjection: (() => void) | null = null
/** 페이지 전환·메시지 교체 후 비동기 콜백이 언마운트된 vnode를 갱신하지 않도록 */
let isMessageItemAlive = true

onBeforeUnmount(() => {
  isMessageItemAlive = false
  document.removeEventListener('click', onDocumentClickForHtmlPreview)
  cancelPsychologyRadarUiInjection?.()
  cancelPsychologyRadarUiInjection = null
})

onMounted(() => {
  document.addEventListener('click', onDocumentClickForHtmlPreview)
  void nextTick(hydrateHtmlPreviewIframes)
})

// 미리보기가 포함될 수 있는 본문 HTML이 실제로 바뀔 때만 주입 (onUpdated 전체 트리거 대비 호출 최소화)
watch([renderedHtml, beforeChartHtml, afterChartHtml], () => {
  void nextTick(hydrateHtmlPreviewIframes)
})

watch(
  () =>
    [
      props.message.logId,
      props.message.rContent,
      props.message.agentId,
      props.message.isStreaming,
      props.message.surveyAnswers,
      chatIndexAgents.value.map((a) => a.agentId).join(','),
    ] as const,
  ([, rContent, agentId, isStreaming]) => {
    const raw = rContent ?? ''
    const agentIdStr = agentId ?? ''
    const isRadar = isSurveyRadarAgent(agentIdStr)
    const isPexels = isSurveyPexelsAgent(agentIdStr)
    const gateKey = `${props.message.logId}:${isRadar}:${isPexels}`

    if (gateKey !== lastSurveyAnswerGateKey) {
      resetSurveyAnswerRenderState()
      lastSurveyAnswerGateKey = gateKey
    }

    // Pexels만 켠 SURVEY (showRadarChart: false) — 디지털 과부하 등
    if (!isRadar && isPexels) {
      if (isStreaming) {
        renderedHtml.value = renderMarkdownHtml(removeKeywordLines(raw))
        return
      }
      if (!pexelsOnlyFetchDone) {
        pexelsOnlyFetchDone = true
        injectPexelsIntoRenderedHtml(raw, props.message.logId)
      }
      return
    }

    if (!isRadar) {
      renderedHtml.value = renderMarkdownHtml(raw)
      return
    }

    const { found, before, after } = extractAiImageMarkerSection(raw)

    if (!found) {
      // 마커 미발견: 스트리밍 중에도 전체 내용 실시간 렌더
      renderedHtml.value = renderMarkdownHtml(removeKeywordLines(raw))
      return
    }

    // ── [방사형그래프] 마커 발견 ──────────────────────────────────────────
    markerFound.value = true

    // 섹션 1~3 실시간 갱신 (스트리밍 중에도 계속 업데이트)
    beforeChartHtml.value = renderMarkdownHtml(removeKeywordLines(before))

    // 섹션 4~7: 스트리밍 중에는 Pexels 키워드 줄을 제거하지 않고 원문 표시 — 완료 후에만 이미지 주입
    if (!pexelsFetchDone && isStreaming) {
      afterChartHtml.value = renderMarkdownHtml(after)
    }

    // 마커 최초 발견 시 차트 데이터 — 캐시는 API 대기 없이 바로 올 수 있어 JSON 주입만 짧게 지연
    if (!radarChartFetchDone) {
      radarChartFetchDone = true
      radarChartLoading.value = true
      const logIdForChart = props.message.logId

      const cached = getRadarChartCache(logIdForChart)
      if (cached) {
        cancelPsychologyRadarUiInjection?.()
        cancelPsychologyRadarUiInjection = schedulePsychologyRadarUiInjection(() => {
          if (!isMessageItemAlive || props.message.logId !== logIdForChart) return
          radarChartData.value = cached
          radarChartLoading.value = false
        })
      } else {
        const surveyConfig = resolveSurveyConfigByAgentId(props.message.agentId ?? '', chatIndexAgents.value)
        if (surveyConfig) setActiveSurveyConfig(surveyConfig)
        const answersForRadar = resolveSurveyAnswersForRadar()
        fetchPsychologyRadarChartData(extractSections1to4(raw), answersForRadar, surveyGender.value).then(
          (chartData) => {
            if (!isMessageItemAlive || props.message.logId !== logIdForChart) return
            radarChartLoading.value = false
            if (chartData) {
              setRadarChartCache(logIdForChart, chartData)
              radarChartData.value = chartData
            }
          },
        )
      }
    }

    // Pexels 이미지: 키워드 섹션이 완성되는 스트리밍 완료 후에만 처리
    if (isStreaming) return

    // ── 스트리밍 완료 이후 1회 ────────────────────────────────────────────
    if (!pexelsFetchDone) {
      pexelsFetchDone = true
      const logIdForPexels = props.message.logId
      const { beforeText, afterText } = extractKeywordSection(after)
      afterChartHtml.value = renderMarkdownHtml(beforeText) + PEXELS_LOADING_HTML + renderMarkdownHtml(afterText)
      fetchAndInjectPexelsImages(after, logIdForPexels).then(({ beforeText: bt, afterText: at, gridHtml }) => {
        if (!isMessageItemAlive || props.message.logId !== logIdForPexels) return
        afterChartHtml.value = renderMarkdownHtml(bt) + gridHtml + renderMarkdownHtml(at)
      })
    }
  },
  { immediate: true },
)

// ── 기타 computed / 유틸 ──────────────────────────────────────────────────
/** 현재 메시지 agentId에 해당하는 에이전트 정보 — 테마 아이콘·색상 공통 */
const themeAgent = computed<Agent | null>(() => {
  if (props.message.agentId) {
    return chatIndexAgents.value.find((a) => a.agentId === props.message.agentId) ?? null
  }
  if (props.message.type === 'dataQuestionClarification') {
    return selectedChatThemeAgent.value
  }
  return null
})

const isSurveyRadarAnswer = computed(
  () => props.message.type === 'answer' && isSurveyRadarAgent(props.message.agentId ?? ''),
)

/** 설문 메시지용 subCfg 기반 설정 */
const messageSurveyConfig = computed(() => {
  if (props.message.type !== 'survey') return null
  const agent = themeAgent.value
  if (agent) return parseSurveyConfigFromAgent(agent)
  if (props.message.agentId) {
    return resolveSurveyConfigByAgentId(props.message.agentId, chatIndexAgents.value)
  }
  return null
})

// ── RECOMMEND 에이전트 ───────────────────────────────────────────────────────

/** RECOMMEND 파이프라인 answer — JSON은 recommend 카드에서만 표시 (일반 채팅 answer와 분리) */
const isRecommendAgentAnswer = computed(
  () => props.message.type === 'answer' && isRecommendPipelineAnswer(props.message, allMessages.value),
)

const messageRecommendConfig = computed((): RecommendAgentConfig | null => {
  if (props.message.type !== 'recommend') return null
  const agent = themeAgent.value
  if (agent) return parseRecommendConfigFromAgent(agent)
  if (props.message.agentId) {
    return resolveRecommendConfigByAgentId(props.message.agentId, chatIndexAgents.value)
  }
  return null
})

// ── TRANSLATE 에이전트 ───────────────────────────────────────────────────────

const messageTranslateConfig = computed((): TranslateAgentConfig | null => {
  if (props.message.type !== 'translation') return null
  const agent = themeAgent.value
  if (agent) return parseTranslateConfigFromAgent(agent)
  if (props.message.agentId) {
    return resolveTranslateConfigByAgentId(props.message.agentId, chatIndexAgents.value)
  }
  return null
})

const recommendCardDisplayMode = computed((): 'form' | 'result' | 'combined' => {
  if (props.message.type !== 'recommend') return 'combined'
  if (props.message.recommendCardRole === 'result') return 'result'
  if (props.message.recommendCardRole === 'form' || !props.message.recommendSubmitted) return 'form'
  return 'combined'
})

const isRecommendFormCard = computed(() => recommendCardDisplayMode.value === 'form')

/** 미제출 recommend 폼 카드가 있으면 '다시 추천받기' 비활성 */
const isRecommendRetryDisabled = computed(() =>
  allMessages.value.some((m) => m.type === 'recommend' && m.recommendSubmitted !== true),
)

const linkedRecommendAnswerMessage = computed(() => {
  if (props.message.type !== 'recommend' || isRecommendFormCard.value) return undefined
  const linked = findLinkedRecommendAnswerMessage(allMessages.value, props.message)
  if (linked) return linked
  const answerLogId = getRecommendImageEnrichmentCacheKey(props.message)
  if (!answerLogId) return undefined
  return allMessages.value.find((m) => m.type === 'answer' && m.logId === answerLogId)
})

const recommendImageEnrichmentCacheKey = computed(() => {
  if (props.message.type !== 'recommend' || isRecommendFormCard.value) return ''
  return getRecommendImageEnrichmentCacheKey(props.message)
})

/** 스트리밍 완료 후에만 iTunes·Pexels 이미지 enrichment API 호출 */
const recommendImageEnrichmentCacheKeyForFetch = computed(() => {
  if (linkedRecommendAnswerMessage.value?.isStreaming === true) return ''
  return recommendImageEnrichmentCacheKey.value
})

const resolvedRecommendations = computed<RecommendResultItem[]>(() => {
  if (props.message.type !== 'recommend' || isRecommendFormCard.value) return []
  const answer = linkedRecommendAnswerMessage.value
  const parsedFromAnswer = answer
    ? normalizeRecommendResultItems(parseRecommendJsonArray(String(answer.rContent ?? '')))
    : []

  // 스트리밍 중에는 answer.rContent를 매 청크마다 재파싱 (injected 캐시 무시)
  if (answer?.isStreaming) return parsedFromAnswer

  const injected = props.message.recommendDisplayRecommendations
  if (Array.isArray(injected) && injected.length > 0) {
    return normalizeRecommendResultItems(injected)
  }
  return parsedFromAnswer
})

const isRecommendationsPending = computed(
  () =>
    !isRecommendFormCard.value &&
    linkedRecommendAnswerMessage.value?.isStreaming === true &&
    resolvedRecommendations.value.length === 0,
)

const isRecommendationResponseStreaming = computed(
  () =>
    !isRecommendFormCard.value &&
    linkedRecommendAnswerMessage.value?.isStreaming === true &&
    resolvedRecommendations.value.length > 0,
)

const recommendEnrichmentRContent = computed(() => {
  if (isRecommendFormCard.value) return ''
  return String(linkedRecommendAnswerMessage.value?.rContent ?? '')
})

const onRecommendationsEnriched = (items: RecommendResultItem[]) => {
  const target = allMessages.value.find((m) => m.logId === props.message.logId && m.type === 'recommend')
  if (target) target.recommendDisplayRecommendations = [...items]
}

watch(
  () =>
    linkedRecommendAnswerMessage.value
      ? [
          linkedRecommendAnswerMessage.value.logId,
          linkedRecommendAnswerMessage.value.rContent,
          linkedRecommendAnswerMessage.value.isStreaming,
        ]
      : null,
  () => {
    const answer = linkedRecommendAnswerMessage.value
    if (!answer || props.message.type !== 'recommend' || isRecommendFormCard.value) return
    const storedLinkId = String(props.message.recommendAnswerLogId ?? '').trim()
    if (storedLinkId && storedLinkId !== answer.logId && isRecommendPipelineAnswer(answer, allMessages.value)) {
      migrateRecommendMessagesForAnswerLogId(allMessages.value, storedLinkId, answer.logId)
    }
    syncRecommendResultFromAnswer(allMessages.value, answer)
  },
  { immediate: true },
)

// ── AUTO_RECOMMEND 에이전트 ─────────────────────────────────────────────────

/** AUTO_RECOMMEND 파이프라인 answer — JSON은 autoRecommend 카드에서만 표시 */
const isAutoRecommendPipelineAnswerLocal = (message: ChatMessage) =>
  isAutoRecommendPipelineAnswer(message, chatIndexAgents.value)

const isAutoRecommendAnswer = computed(() => isAutoRecommendPipelineAnswerLocal(props.message))

const messageAutoRecommendConfig = computed(() => {
  if (props.message.type !== 'autoRecommend') return null
  const agent = themeAgent.value
  if (agent) return parseAutoRecommendConfigFromAgent(agent)
  if (props.message.agentId) {
    return resolveAutoRecommendConfigByAgentId(props.message.agentId, chatIndexAgents.value)
  }
  return null
})

const linkedAutoRecommendAnswerMessage = computed(() => {
  if (props.message.type !== 'autoRecommend') return undefined
  const cardIndex = allMessages.value.findIndex((m) => m.logId === props.message.logId)
  if (cardIndex < 0) return undefined
  const nextAnswer = allMessages.value.slice(cardIndex + 1).find((m) => m.type === 'answer')
  if (!nextAnswer || !isAutoRecommendPipelineAnswerLocal(nextAnswer)) return undefined
  return nextAnswer
})

const resolvedAutoRecommendItems = computed<AutoRecommendItem[]>(() => {
  if (props.message.type !== 'autoRecommend') return []
  const answer = linkedAutoRecommendAnswerMessage.value
  const parsedFromAnswer = answer ? parseAutoRecommendJsonArray(String(answer.rContent ?? '')) : []

  // 스트리밍 중에는 answer.rContent를 매 청크마다 재파싱 (injected 캐시 무시)
  if (answer?.isStreaming) return parsedFromAnswer

  const injected = props.message.autoRecommendDisplayItems
  if (Array.isArray(injected) && injected.length > 0) return injected
  return parsedFromAnswer
})

const resolvedNewsCuratorItemsForNewsCard = computed<NewsCuratorItem[]>(() =>
  props.message.type === 'news' ? resolveNewsCuratorItemsForCard(props.message, allMessages.value) : [],
)

/** 미제출 news 카드가 있으면 기존 뉴스픽 '새로운 카테고리 선택하기' 비활성 */
const isNewsReselectDisabled = computed(() =>
  allMessages.value.some((m) => m.type === 'news' && m.newsSubmitted !== true),
)

/** NewsCurator 카드 — `newsIsNew` / `newsReselect` */
const newsCardIsNew = computed(() => (props.message.type === 'news' ? props.message.newsIsNew : undefined))
const newsCardReselect = computed(() => props.message.type === 'news' && props.message.newsReselect === true)

const isAgentCardMessage = computed(
  () =>
    props.message.type === 'recommend' ||
    props.message.type === 'autoRecommend' ||
    props.message.type === 'news' ||
    props.message.type === 'translation',
)

/** answer 행 또는 에이전트 카드에 연결된 answer logId — 지식창고·반응 API 공통 */
const knowledgeActionsLogId = computed(() => {
  if (props.message.type === 'answer') return props.message.logId
  return agentCardFooterLogId.value
})

const knowledgeActionsReaction = computed(() => {
  if (props.message.type === 'answer') return props.message.chatLogReaction
  return agentCardFooterReaction.value
})

/** meme·news·recommend(result) 카드에 대응하는 answer 행 */
const linkedAgentCardAnswer = computed((): ChatMessage | undefined => {
  if (props.message.type === 'recommend' && !isRecommendFormCard.value) {
    return linkedRecommendAnswerMessage.value
  }
  if (props.message.type === 'autoRecommend') {
    return linkedAutoRecommendAnswerMessage.value
  }
  if (props.message.type === 'news') {
    return findLinkedNewsCuratorAnswer(allMessages.value, props.message.logId)
  }
  return undefined
})

/** 지식창고·반응 API logId — 연결 answer 우선 */
const agentCardFooterLogId = computed(() => {
  const fromLinked = String(linkedAgentCardAnswer.value?.logId ?? '').trim()
  if (fromLinked) return fromLinked
  if (props.message.type === 'recommend' && !isRecommendFormCard.value) return recommendImageEnrichmentCacheKey.value
  return ''
})

const agentCardFooterReaction = computed(() => {
  const linked = linkedAgentCardAnswer.value
  if (linked?.chatLogReaction) return linked.chatLogReaction
  const logId = agentCardFooterLogId.value
  if (!logId) return undefined
  return allMessages.value.find((m) => m.type === 'answer' && m.logId === logId)?.chatLogReaction
})

/** 연결 answer 스트리밍 여부 — linked 미탐색 시 logId로 answer 재조회 */
const isLinkedAgentCardAnswerStreaming = computed(() => {
  const linked = linkedAgentCardAnswer.value
  if (linked?.isStreaming === true) return true
  const logId = agentCardFooterLogId.value
  if (!logId) return false
  return allMessages.value.find((m) => m.type === 'answer' && m.logId === logId)?.isStreaming === true
})

const isAgentCardAvatarStreaming = computed(() => {
  if (props.message.type === 'autoRecommend') return isAutoRecommendAnswerStreaming.value
  if (props.message.type === 'news') return isLinkedAgentCardAnswerStreaming.value
  if (props.message.type === 'recommend' && !isRecommendFormCard.value) {
    return isRecommendationsPending.value || isRecommendationResponseStreaming.value
  }
  return false
})

/** 에이전트 카드 하단 지식창고·반응 푸터 — 숨겨진 answer 행 대신 연결된 logId 사용 */
const shouldShowAgentCardKnowledgeFooter = computed(() => {
  if (!agentCardFooterLogId.value || isLinkedAgentCardAnswerStreaming.value) return false

  if (props.message.type === 'autoRecommend') {
    return resolvedAutoRecommendItems.value.length > 0 && props.message.autoRecommendSubmitted === true
  }
  if (props.message.type === 'news') {
    return resolvedNewsCuratorItemsForNewsCard.value.length > 0 && props.message.newsSubmitted === true
  }
  if (props.message.type === 'recommend' && !isRecommendFormCard.value) {
    return (
      props.message.recommendSubmitted === true &&
      resolvedRecommendations.value.length > 0 &&
      !isRecommendationsPending.value &&
      !isRecommendationResponseStreaming.value
    )
  }
  return false
})

/** 답변 액션 푸터 노출 조건을 한곳에서 관리 (로그 미저장 시 좋아요/싫어요 등 액션 숨김) */
const shouldShowMessageFooter = computed(
  () => !props.message.isStreaming && !isAutoRecommendAnswer.value && !props.message.chatLogMissing,
)

/** 텍스트 입력 번역 결과 답변 — 형식 선택 후 파일 다운로드 컨트롤 노출 대상 */
const isTranslateResultAnswer = computed(() => isTranslateTextResultAnswer(props.message, chatIndexAgents.value))

const translateDownloadFormat = ref<string>('docx')
const translateDownloadFormatOptions = [
  { label: '.docx', value: 'docx' },
  { label: '.txt', value: 'txt' },
]

const onDownloadTranslationResult = () => {
  downloadTranslationResult(props.message.rContent ?? '', translateDownloadFormat.value, '번역결과')
}

/** 다운로드 진행 중인 생성 파일 키 — 한 번에 하나만 받는다 */
const downloadingGeneratedFileKey = ref('')

const getGeneratedFileKey = (file: ChatGeneratedFile) => file.downloadUrl ?? file.fileName

/** 공유 화면이 아니고 만료 전인 파일만 행 클릭으로 다운로드 */
const isGeneratedFileDownloadable = (file: ChatGeneratedFile) => !props.isShare && !isGeneratedFileExpired(file)

/** 공유 화면 — 생성 파일은 공유 옵션과 무관하게 목록만 보이고 다운로드는 불가 */
const getGeneratedFileMetaText = (file: ChatGeneratedFile) =>
  props.isShare ? '공유되지 않은 파일입니다' : getGeneratedFileMeta(file)

const onDownloadGeneratedFile = async (file: ChatGeneratedFile) => {
  if (downloadingGeneratedFileKey.value) return
  downloadingGeneratedFileKey.value = getGeneratedFileKey(file)
  try {
    await downloadGeneratedFile(file)
  } catch (err) {
    openToast({ message: err instanceof Error ? err.message : '파일을 다운로드할 수 없습니다.', type: 'error' })
  } finally {
    downloadingGeneratedFileKey.value = ''
  }
}

/** AUTO_RECOMMEND 카드에 대응하는 answer가 아직 스트리밍 중인지 */
const isAutoRecommendAnswerStreaming = computed(() => {
  if (props.message.type !== 'autoRecommend') return false
  return linkedAutoRecommendAnswerMessage.value?.isStreaming === true
})

/** 출처 제목 앞 마크다운 헤더 기호(## 등) 제거 */
const getSourceLabel = (source: ChatGroundingSourceItem) => {
  const raw = String(source.fileName ?? source.title ?? source.url ?? '').trim()
  if (!raw) return '출처'
  return raw.replace(/^#{1,6}\s+/u, '').trim()
}

const isSourceLink = (source: ChatGroundingSourceItem) => {
  return String(source.url ?? '').trim().length > 0
}

/** url 없는 출처 = 파일 출처(칩), url 있는 출처 = 웹 출처(카드) */
const fileSources = computed(() => (props.message.groundingSources ?? []).filter((src) => !isSourceLink(src)))
const webSources = computed(() => (props.message.groundingSources ?? []).filter(isSourceLink))

/** 웹 출처가 카드 4칸을 넘으면 카드 3개 + '더 보기' 카드로 접는다 */
const WEB_SOURCE_GRID_MAX = 4
const WEB_SOURCE_CARD_COUNT = 3
const hasMoreWebSources = computed(() => webSources.value.length > WEB_SOURCE_GRID_MAX)
const webSourceCards = computed(() =>
  hasMoreWebSources.value ? webSources.value.slice(0, WEB_SOURCE_CARD_COUNT) : webSources.value,
)

const isWebSourcesOpen = ref(false)
const toggleWebSources = () => {
  isWebSourcesOpen.value = !isWebSourcesOpen.value
}

/** 카드 하단 도메인 표기 — www. 제거, URL 파싱 실패 시 원문 */
const getSourceDomain = (source: ChatGroundingSourceItem) => {
  const url = String(source.url ?? '').trim()
  try {
    return new URL(url).hostname.replace(/^www\./u, '')
  } catch {
    return url
  }
}

/** 파비콘 자리 — 도메인 첫 글자 */
const getSourceFavText = (source: ChatGroundingSourceItem) => (getSourceDomain(source).charAt(0) || '?').toUpperCase()

const getSourceKey = (source: ChatGroundingSourceItem, idx: number) => {
  return `${source.url ?? source.docFileId ?? source.fileName ?? source.title ?? 'source'}-${idx}`
}

/** ChatMessageActions는 categoryId만 넘김 — logId는 knowledgeActionsLogId(answer·연결 answer 공통) */
const onSelectCategory = (categoryId: string) => {
  const logId = knowledgeActionsLogId.value
  if (!logId) return
  const categoryNm = props.knowledgeList?.find((k) => k.categoryId === categoryId)?.categoryNm ?? ''
  emit('on-select-category', logId, categoryId, categoryNm)
}
</script>

<style lang="scss" scoped>
// guide/ui-chart «Radar + StressScoreGrid» — 전체 영역 약 80% 스케일 (576≈720×0.8, 320≈400×0.8)
.chat-psychology-radar-block {
  max-width: 576px;
  width: 100%;
  margin: 12px auto;
}

.chat-psychology-radar-chart,
.chat-psychology-radar-metrics {
  width: 86%;
  margin-left: auto;
  margin-right: auto;
}

.chat-psychology-radar-chart {
  height: 320px;
}

.chat-psychology-radar-metrics {
  margin-top: $spacing-md;
}
</style>
