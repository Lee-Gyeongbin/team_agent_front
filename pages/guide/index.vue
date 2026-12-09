<template>
  <div class="guide-page">
    <h1 class="guide-title">UI Guide</h1>
    <p class="guide-description">프로젝트 작업현황, 디자인 토큰, UI 컴포넌트, 글로벌 스타일 가이드</p>

    <!-- ============================================ -->
    <!-- 섹션 1: 작업 현황 -->
    <!-- ============================================ -->
    <section class="guide-section">
      <h2 class="section-title">1. 작업 현황</h2>
      <table class="guide-status-table">
        <thead>
          <tr>
            <th>구분</th>
            <th>항목</th>
            <th>URL / 위치</th>
            <th>상태</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in statusList"
            :key="item.name"
          >
            <td>{{ item.category }}</td>
            <td>{{ item.name }}</td>
            <td>
              <a
                v-if="item.url"
                :href="item.url"
                target="_blank"
                class="status-link"
                >{{ item.location }}</a
              >
              <span v-else>{{ item.location }}</span>
            </td>
            <td :class="`status-${item.status}`">
              {{ item.status === 'done' ? '✅ 완료' : item.status === 'wip' ? '🔨 작업중' : '⬜ 미완' }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- ============================================ -->
    <!-- 섹션 2: 디자인 토큰 -->
    <!-- ============================================ -->
    <section class="guide-section">
      <h2 class="section-title">2. 디자인 토큰</h2>

      <!-- 색상 -->
      <h3 class="section-subtitle">색상 (Colors)</h3>
      <div class="guide-tokens">
        <div class="token-row">
          <div
            v-for="color in colorTokens"
            :key="color.name"
            class="guide-swatch"
          >
            <div
              class="swatch-box"
              :style="{ background: color.value }"
            />
            <span class="swatch-label">{{ color.name }}</span>
            <span class="swatch-value">{{ color.value }}</span>
          </div>
        </div>
      </div>

      <!-- 타이포그래피 -->
      <h3 class="section-subtitle">타이포그래피 (Typography)</h3>
      <div class="guide-tokens">
        <div
          v-for="typo in typoTokens"
          :key="typo.name"
          class="guide-typo-item"
        >
          <span class="typo-label">{{ typo.name }} ({{ typo.size }})</span>
          <span
            class="typo-preview"
            :style="{ fontSize: typo.size }"
          >
            다람쥐 헌 쳇바퀴에 타고파 ABCabc 123
          </span>
        </div>
      </div>

      <!-- 간격 -->
      <h3 class="section-subtitle">간격 (Spacing)</h3>
      <div class="guide-tokens">
        <div
          v-for="sp in spacingTokens"
          :key="sp.name"
          class="guide-spacing-item"
        >
          <span class="spacing-label">{{ sp.name }}</span>
          <div
            class="spacing-bar"
            :style="{ width: sp.value }"
          />
          <span class="spacing-value">{{ sp.value }}</span>
        </div>
      </div>

      <!-- 둥글기 -->
      <h3 class="section-subtitle">둥글기 (Border Radius)</h3>
      <div class="guide-tokens">
        <div class="token-row">
          <div
            v-for="r in radiusTokens"
            :key="r.name"
            class="guide-radius-item"
          >
            <div
              class="radius-box"
              :style="{ borderRadius: r.value }"
            />
            <span class="radius-label">{{ r.name }} ({{ r.value }})</span>
          </div>
        </div>
      </div>

      <!-- 그림자 -->
      <h3 class="section-subtitle">그림자 (Shadows)</h3>
      <div class="guide-tokens">
        <div class="token-row">
          <div
            v-for="s in shadowTokens"
            :key="s.name"
            class="guide-shadow-item"
          >
            <div
              class="shadow-box"
              :style="{ boxShadow: s.value }"
            />
            <span class="shadow-label">{{ s.name }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ============================================ -->
    <!-- 섹션 3: UI 컴포넌트 -->
    <!-- ============================================ -->
    <section class="guide-section">
      <h2 class="section-title">3. UI 컴포넌트</h2>

      <div class="guide-component-grid">
        <NuxtLink
          v-for="comp in componentList"
          :key="comp.name"
          :to="comp.to"
          class="component-card"
        >
          <div class="component-card-header">
            <span class="component-card-name">{{ comp.name }}</span>
            <span class="component-card-arrow">→</span>
          </div>
          <p class="component-card-desc">{{ comp.description }}</p>
          <div class="component-card-tags">
            <span
              v-for="tag in comp.tags"
              :key="tag"
              class="component-card-tag"
              >{{ tag }}</span
            >
          </div>
        </NuxtLink>
      </div>
    </section>

    <!-- ============================================ -->
    <!-- 섹션 3.5: 폼 유효성 검사 패턴 -->
    <!-- ============================================ -->
    <section class="guide-section">
      <h2 class="section-title">폼 유효성 검사 패턴</h2>
      <p class="guide-description">필수 필드 미입력 시 토스트 알림 + 해당 필드로 스크롤 이동 + 포커스</p>

      <div class="guide-demo">
        <p class="demo-label">라이브 데모</p>
        <div class="demo-box">
          <div style="display: flex; flex-direction: column; gap: 12px; max-width: 400px">
            <div>
              <label style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 4px"
                >이름 <span style="color: #ef4444">*</span></label
              >
              <UiInput
                ref="demoNameRef"
                v-model="demoName"
                placeholder="이름을 입력하세요"
                size="md"
              />
            </div>
            <div>
              <label style="display: block; font-size: 14px; font-weight: 700; margin-bottom: 4px"
                >이메일 <span style="color: #ef4444">*</span></label
              >
              <UiInput
                ref="demoEmailRef"
                v-model="demoEmail"
                placeholder="이메일을 입력하세요"
                size="md"
              />
            </div>
            <UiButton
              variant="primary"
              size="md"
              @click="onDemoSave"
            >
              저장 테스트
            </UiButton>
          </div>
        </div>
      </div>

      <h3 style="margin: 16px 0 8px; font-size: 15px; font-weight: 700">사용법</h3>
      <pre
        class="guide-code"
        v-text="validationCodeExample"
      />

      <h3 style="margin: 16px 0 8px; font-size: 15px; font-weight: 700">규칙</h3>
      <table class="guide-props-table">
        <thead>
          <tr>
            <th>상황</th>
            <th>사용</th>
            <th>비고</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>필수 필드 미입력</td>
            <td><code>openToast({ type: 'warning' })</code> + <code>focusField()</code></td>
            <td>모달(openAlert) 사용 금지 — 포커스 뺏김</td>
          </tr>
          <tr>
            <td>저장 성공</td>
            <td><code>openToast({ message })</code></td>
            <td>기본 type (info)</td>
          </tr>
          <tr>
            <td>삭제 확인</td>
            <td><code>openConfirm({ title, message })</code></td>
            <td>Promise&lt;boolean&gt; 반환</td>
          </tr>
          <tr>
            <td>접힌 섹션 안의 필드</td>
            <td><code>sectionCollapsed[n] = false</code> 후 <code>focusField()</code></td>
            <td>섹션 펼침 → 포커스</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- ============================================ -->
    <!-- 섹션 4: 아이콘 -->
    <!-- ============================================ -->
    <section class="guide-section">
      <h2 class="section-title">4. 아이콘</h2>

      <div class="guide-demo">
        <p class="demo-label">사이즈 클래스 비교</p>
        <div class="demo-box">
          <div style="display: flex; align-items: center; gap: 16px">
            <span
              v-for="size in [12, 16, 20, 24, 28, 32, 36, 40, 48]"
              :key="size"
              style="display: flex; flex-direction: column; align-items: center; gap: 4px"
            >
              <i :class="['icon-ai-chat', `size-${size}`]" />
              <span style="font-size: 11px; color: #64748b">.size-{{ size }}</span>
            </span>
          </div>
        </div>
        <pre class="demo-code">
&lt;i class="icon-ai-chat size-24" /&gt;
&lt;i class="icon-ai-chat size-32" /&gt;
&lt;i class="icon-ai-chat size-48" /&gt;</pre
        >
      </div>

      <div class="guide-demo">
        <p class="demo-label">등록된 아이콘</p>
        <div class="demo-box">
          <div
            v-for="group in iconGroups"
            :key="group.title"
            class="icon-group-section"
          >
            <h4 class="icon-group-title">{{ group.title }}</h4>
            <div class="guide-icon-grid">
              <div
                v-for="icon in group.icons"
                :key="icon.class"
                class="icon-item"
              >
                <i :class="[icon.class, 'size-20']" />
                <span class="icon-name">.{{ icon.class }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
// ============================================
// 🔽 더미 데이터 — 백엔드 연결 시 API로 교체
// ============================================

// 폼 유효성 검사 코드 예시
const validationCodeExample = [
  '<!-- 1. template: ref 추가 -->',
  '<UiInput ref="nameRef" v-model="form.name" />',
  '',
  '<!-- 2. script -->',
  "import { openToast } from '~/composables/useToast'",
  '',
  '// ref 선언',
  'const nameRef = ref<{ $el?: HTMLElement } | null>(null)',
  '',
  '// 포커스 헬퍼 (복붙해서 사용)',
  'const focusField = (fieldRef: { value: any }) => {',
  '  nextTick(() => {',
  '    const el = fieldRef.value?.$el || fieldRef.value',
  '    if (el instanceof HTMLElement) {',
  "      el.scrollIntoView({ behavior: 'smooth', block: 'center' })",
  "      const input = el.querySelector('input, select, textarea') || el",
  "      if ('focus' in input) (input as HTMLElement).focus()",
  '    }',
  '  })',
  '}',
  '',
  '// 저장 시 유효성 검사',
  'const onSave = () => {',
  '  if (!form.value.name.trim()) {',
  "    openToast({ message: '이름을 입력해주세요.', type: 'warning' })",
  '    focusField(nameRef)',
  '    return',
  '  }',
  '  // 저장 로직...',
  "  openToast({ message: '저장되었습니다.' })",
  '}',
].join('\n')

// 폼 유효성 검사 데모
const demoName = ref('')
const demoEmail = ref('')
const demoNameRef = ref<{ $el?: HTMLElement } | null>(null)
const demoEmailRef = ref<{ $el?: HTMLElement } | null>(null)

const focusField = (fieldRef: { value: any }) => {
  nextTick(() => {
    const el = fieldRef.value?.$el || fieldRef.value
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      const input = el.querySelector('input, select, textarea') || el
      if ('focus' in input) (input as HTMLElement).focus()
    }
  })
}

const onDemoSave = () => {
  if (!demoName.value.trim()) {
    openToast({ message: '이름을 입력해주세요.', type: 'warning' })
    focusField(demoNameRef)
    return
  }
  if (!demoEmail.value.trim()) {
    openToast({ message: '이메일을 입력해주세요.', type: 'warning' })
    focusField(demoEmailRef)
    return
  }
  openToast({ message: '저장되었습니다.' })
  demoName.value = ''
  demoEmail.value = ''
}

// 섹션 1: 작업 현황
// url: 클릭 시 새 창으로 열 수 있는 경로 (동적 파라미터 포함 URL은 제외)
const statusList = [
  { category: '페이지', name: '대시보드', location: '/stats', url: '/stats', status: 'done' },
  { category: '페이지', name: '채팅 메인', location: '/chat', url: '/chat', status: 'done' },
  { category: '페이지', name: '채팅 상세', location: '/chat/:id', url: '', status: 'wip' },
  { category: '페이지', name: '라이브러리', location: '/library', url: '/library', status: 'done' },
  { category: '페이지', name: '에이전트 목록', location: '/agent-manage', url: '/agent-manage', status: 'done' },
  { category: '페이지', name: 'LLM 관리', location: '/llm', url: '/llm', status: 'done' },
  { category: '페이지', name: '프롬프트 관리', location: '/prompt-manage', url: '/prompt-manage', status: 'wip' },
  { category: '페이지', name: '컨텐츠저장소', location: '/repository', url: '/repository', status: 'wip' },
  { category: '페이지', name: '로그인', location: '/login', url: '/login', status: 'pending' },
]

// 섹션 2: 디자인 토큰 — 색상 (_variables.scss 기준)
const colorTokens = [
  { name: '$color-primary', value: '#3c69db' },
  { name: '$color-primary-hover', value: '#1d4ed8' },
  { name: '$color-primary-dark', value: '#2b43a2' },
  { name: '$color-primary-dark-hover', value: '#1d3589' },
  { name: '$color-secondary', value: '#64748b' },
  { name: '$color-background', value: '#f4f7f9' },
  { name: '$color-surface', value: '#f8fafc' },
  { name: '$color-border', value: '#dce4e9' },
  { name: '$color-text-dark', value: '#2d3139' },
  { name: '$color-text-primary', value: '#4d5462' },
  { name: '$color-text-secondary', value: '#64748b' },
  { name: '$color-text-disabled', value: '#94a3b8' },
  { name: '$color-success', value: '#22c55e' },
  { name: '$color-error', value: '#ef4444' },
  { name: '$color-warning', value: '#f59e0b' },
  { name: '$color-info', value: '#3b82f6' },
]

// 타이포그래피
const typoTokens = [
  { name: '$font-size-xs', size: '0.75rem' },
  { name: '$font-size-sm', size: '0.875rem' },
  { name: '$font-size-base', size: '1rem' },
  { name: '$font-size-lg', size: '1.125rem' },
  { name: '$font-size-xl', size: '1.25rem' },
  { name: '$font-size-2xl', size: '1.5rem' },
]

// 간격
const spacingTokens = [
  { name: '$spacing-xs', value: '4px' },
  { name: '$spacing-sm', value: '8px' },
  { name: '$spacing-md', value: '16px' },
  { name: '$spacing-lg', value: '24px' },
  { name: '$spacing-xl', value: '32px' },
  { name: '$spacing-2xl', value: '48px' },
]

// 둥글기 (_variables.scss 기준)
const radiusTokens = [
  { name: '$border-radius-sm', value: '4px' },
  { name: '$border-radius-base', value: '6px' },
  { name: '$border-radius-lg', value: '8px' },
  { name: '$border-radius-full', value: '9999px' },
]

// 그림자
const shadowTokens = [
  { name: '$shadow-sm', value: '0 1px 2px rgba(0,0,0,0.05)' },
  { name: '$shadow-md', value: '0 4px 12px rgba(0,0,0,0.08)' },
  { name: '$shadow-lg', value: '0 8px 30px rgba(0,0,0,0.12)' },
]

// 섹션 3: UI 컴포넌트 카드 목록
const componentList = [
  {
    name: 'UiTextarea',
    to: '/guide/ui-textarea',
    description: 'v-model 지원, autoResize, maxRows 제한 등',
    tags: ['v-model', 'autoResize', 'disabled'],
  },
  {
    name: 'UiSelect',
    to: '/guide/ui-select',
    description: 'v-model 지원 네이티브 Select — size 3단계 (sm/md/lg)',
    tags: ['v-model', 'size', 'placeholder', 'disabled'],
  },
  {
    name: 'UiMultiSelect',
    to: '/guide/ui-multiselect',
    description: 'Radix Popover 기반 멀티 선택 — 배열 v-model, maxLabels 축약, size·radius',
    tags: ['v-model', 'options', 'maxLabels', 'checkbox'],
  },
  {
    name: 'UiButton',
    to: '/guide/ui-button',
    description: 'variant / size / icon / iconOnly 지원 버튼 컴포넌트',
    tags: ['variant', 'size', 'icon-left', 'icon-right', 'iconOnly'],
  },
  {
    name: 'UiBadge',
    to: '/guide/ui-badge',
    description: 'variant 4종 / icon-left / icon-right / iconOnly 지원 배지 컴포넌트',
    tags: ['variant', 'icon-left', 'icon-right', 'iconOnly'],
  },
  {
    name: 'UiChart',
    to: '/guide/ui-chart',
    description: 'Chart.js 기반 차트 — bar, line, pie, mixed, horizontalBar, radar 6종',
    tags: ['type', 'config', 'showLegend'],
  },
  {
    name: 'UiInput',
    to: '/guide/ui-input',
    description: 'v-model 지원 텍스트 입력 — size, 검색 타입, 아이콘 슬롯',
    tags: ['v-model', 'type', 'size', 'icon-left', 'icon-right'],
  },
  {
    name: 'UiDatePicker',
    to: '/guide/ui-date-picker',
    description: 'Radix-vue DatePicker 기반 — 한국어 로케일, 세그먼트·캘린더, date/datetime/month 모드',
    tags: ['v-model', 'type', 'date', 'datetime', 'month', 'locale'],
  },
  {
    name: 'UiTable',
    to: '/guide/ui-table',
    description: '컬럼 정의 기반 데이터 테이블 — 정렬, 고정 헤더, 셀 커스터마이징',
    tags: ['columns', 'data', 'stickyHeader', 'slot'],
  },
  {
    name: 'UiModal',
    to: '/guide/ui-modal',
    description: 'center/right 모달 공통 컴포넌트 — 오버레이, 닫기, 슬롯 지원',
    tags: ['position', 'title', 'showOverlay', 'slot'],
  },
  {
    name: 'UiDropdownMenu',
    to: '/guide/ui-dropdown-menu',
    description: 'Radix-vue 기반 드롭다운 메뉴 — 아이콘, danger 색상, 위치 조정 지원',
    tags: ['items', 'trigger', 'icon', 'danger', 'side', 'align'],
  },
  {
    name: 'UiCodeBlock',
    to: '/guide/ui-code-block',
    description: '코드 표시 + 복사 버튼 내장 코드 블록 컴포넌트',
    tags: ['code', 'copy', 'dark-theme'],
  },
  {
    name: 'UiCheckbox',
    to: '/guide/ui-checkbox',
    description: 'v-model 지원 체크박스 — label, disabled, 슬롯 지원',
    tags: ['v-model', 'label', 'disabled', 'slot'],
  },
  {
    name: 'UiTab',
    to: '/guide/ui-tab',
    description: 'v-model 지원 탭 컴포넌트 — 밑줄 스타일',
    tags: ['v-model', 'tabs'],
  },
  {
    name: 'UiToggle',
    to: '/guide/ui-toggle',
    description: 'v-model 지원 토글 스위치 컴포넌트',
    tags: ['v-model', 'switch'],
  },
  {
    name: 'UiEmpty',
    to: '/guide/ui-empty',
    description: '빈 상태 공통 컴포넌트 — 아이콘, 텍스트, 설명, 액션 슬롯',
    tags: ['icon', 'title', 'description', 'slot'],
  },
  {
    name: 'UiLoading',
    to: '/guide/ui-loading',
    description: '로딩 스피너 + 텍스트 공통 컴포넌트 (오버레이 dim 모드 지원)',
    tags: ['text', 'spinner', 'overlay', 'dim'],
  },
  {
    name: 'UiToast',
    to: '/guide/ui-toast',
    description: '우측 상단 토스트 알림 — 타입별 색상/아이콘, 다중 스택, 자동 닫기',
    tags: ['openToast', 'type', 'duration', 'stack'],
  },
  {
    name: 'UiPagination',
    to: '/guide/ui-pagination',
    description: 'v-model 지원 페이지네이션 — 총 건수, 이전/다음, 페이지 번호, 말줄임',
    tags: ['v-model', 'totalCount', 'pageSize', 'totalLabel'],
  },
  {
    name: 'UiSettingSection',
    to: '/guide/ui-setting-section',
    description: '접기/펼치기 설정 섹션 — collapsible, 라벨 너비 제어',
    tags: ['title', 'collapsible', 'defaultCollapsed', 'labelWidth'],
  },
  {
    name: 'UiFormField',
    to: '/guide/ui-form-field',
    description: '설정 폼 필드 — 라벨 + 필수표시 + 힌트 + 단위',
    tags: ['label', 'required', 'hint', 'unit', 'alignTop'],
  },
  {
    name: 'UiTooltip',
    to: '/guide/ui-tooltip',
    description: 'Radix-vue 기반 툴팁 — 방향, 딜레이, 화살표, 커스텀 콘텐츠',
    tags: ['content', 'side', 'delayDuration', 'showArrow'],
  },
  {
    name: 'UiTag',
    to: '/guide/ui-tag',
    description: '태그/칩 컴포넌트 — variant 6종, 닫기 버튼, 크기',
    tags: ['label', 'variant', 'closable', 'size'],
  },
  {
    name: 'UiStatCard',
    to: '/guide/ui-stat-card',
    description: '요약 통계 카드 — 아이콘 + 라벨 + 값 + 부가 정보',
    tags: ['icon', 'label', 'value', 'sub', 'color'],
  },
  {
    name: 'UiStatusBadge',
    to: '/guide/ui-status-badge',
    description: '상태 표시 뱃지 — active/inactive/draft 등 자동 라벨',
    tags: ['status', 'label', 'size'],
  },
  {
    name: 'UiFileUpload',
    to: '/guide/ui-file-upload',
    description: '파일 업로드 — 드래그앤드롭, 다중 파일, 파일 목록, 크기 표시',
    tags: ['v-model', 'multiple', 'accept', 'hint', 'maxSize'],
  },
]

// 섹션 4: 아이콘 목록 (그룹별로 구분) — _icons.custom.scss와 동기화
const iconGroups = [
  {
    title: '사이드바 아이콘',
    icons: [
      { class: 'icon-menu' },
      { class: 'icon-sidebar-panel' },
      { class: 'icon-sidebar-panel-expand' },
      { class: 'icon-sidebar-panel-collapse' },
      { class: 'icon-ai-chat' },
      { class: 'icon-sidebar-database' },
      { class: 'icon-sidebar-idea' },
      { class: 'icon-sidebar-settings' },
      { class: 'icon-sidebar-arrow-down' },
      { class: 'icon-sidebar-more' },
      { class: 'icon-chart' },
      { class: 'icon-system' },
      { class: 'icon-group' },
      { class: 'icon-settings' },
      { class: 'icon-knowledge' },
      { class: 'icon-database' },
      { class: 'icon-refund-back' },
      { class: 'icon-document-search' },
      { class: 'icon-sidebar-community' },
      { class: 'icon-sidebar-delete' },
      { class: 'icon-sidebar-edit' },
      { class: 'icon-sidebar-magic-wand' },
      { class: 'icon-sidebar-pin' },
      { class: 'icon-sidebar-un-pin' },
      { class: 'icon-sidebar-share' },
      { class: 'icon-sidebar-arrow-right' },
    ],
  },
  {
    title: '로그인 아이콘',
    icons: [{ class: 'icon-error' }, { class: 'icon-warning-triangle' }, { class: 'icon-wifi-off' }],
  },
  {
    title: 'chat 아이콘',
    icons: [{ class: 'icon-sparkle' }, { class: 'icon-send' }],
  },
  {
    title: '채팅 아이콘',
    icons: [
      { class: 'icon-bot' },
      { class: 'icon-copy' },
      { class: 'icon-thumbs-up' },
      { class: 'icon-thumbs-down' },
      { class: 'icon-chat-copy' },
      { class: 'icon-chat-open-book' },
      { class: 'icon-chat-refresh' },
      { class: 'icon-play' },
      { class: 'icon-play-circle' },
      { class: 'icon-refresh' },
      { class: 'icon-more' },
      { class: 'icon-more-vertical' },
      { class: 'icon-regenerate' },
    ],
  },
  {
    title: '헤더 아이콘',
    icons: [{ class: 'icon-notification' }, { class: 'icon-user' }],
  },
  {
    title: 'library 아이콘',
    icons: [
      { class: 'icon-search' },
      { class: 'icon-archive' },
      { class: 'icon-delete' },
      { class: 'icon-delete-bg' },
      { class: 'icon-add-dot' },
      { class: 'icon-diamond' },
      { class: 'icon-heart' },
      { class: 'icon-plus' },
      { class: 'icon-logout' },
      { class: 'icon-sql' },
    ],
  },
  {
    title: '드롭다운 아이콘',
    icons: [
      { class: 'icon-dropdown-category' },
      { class: 'icon-dropdown-document' },
      { class: 'icon-dropdown-department-line' },
      { class: 'icon-dropdown-calculator' },
      { class: 'icon-dropdown-system' },
      { class: 'icon-edit' },
      { class: 'icon-trashcan' },
      { class: 'icon-view' },
      { class: 'icon-image' },
      { class: 'icon-transfer' },
      { class: 'icon-star-line' },
      { class: 'icon-star-fill' },
      { class: 'icon-copy-gray' },
    ],
  },
  {
    title: '관련자료 패널 아이콘',
    icons: [
      { class: 'icon-expand' },
      { class: 'icon-collapse' },
      { class: 'icon-close' },
      { class: 'icon-close-gray' },
      { class: 'icon-close-bg' },
      { class: 'icon-arrow-right' },
      { class: 'icon-arrow-left-sm' },
      { class: 'icon-arrow-right-sm' },
      { class: 'icon-chevron-right-sm' },
      { class: 'icon-agent-knowledge' },
      { class: 'icon-agent-database' },
      { class: 'icon-agent-microphone' },
      { class: 'icon-agent-translate' },
      { class: 'icon-agent-researcher' },
      { class: 'icon-globe' },
      { class: 'icon-agent-risk' },
      { class: 'icon-minus' },
      { class: 'icon-plus-zoom' },
      { class: 'icon-download' },
      { class: 'icon-print' },
    ],
  },
  {
    title: '공통',
    icons: [{ class: 'icon-arrow-down' }],
  },
  {
    title: '시각화 패널 아이콘',
    icons: [
      { class: 'icon-file-ai' },
      { class: 'icon-chart-ai' },
      { class: 'icon-axis-arrow' },
      { class: 'icon-subtract' },
      { class: 'icon-bar-chart' },
      { class: 'icon-line-chart' },
      { class: 'icon-pie-chart' },
      { class: 'icon-chevron-down' },
    ],
  },
  {
    title: '뱃지 아이콘',
    icons: [
      { class: 'icon-data-line-small' },
      { class: 'icon-comment-other' },
      { class: 'icon-book' },
      { class: 'icon-diamond-small' },
    ],
  },
  {
    title: '에이전트 아이콘',
    icons: [
      { class: 'icon-move-handle' },
      { class: 'icon-sparkle-agent' },
      { class: 'icon-link-agent' },
      { class: 'icon-edit-agent' },
      { class: 'icon-setting-agent' },
      { class: 'icon-lunch-agent' },
      { class: 'icon-weekender-agent' },
      { class: 'icon-email' },
      { class: 'icon-document' },
      { class: 'icon-chunk' },
      { class: 'icon-sync' },
      { class: 'icon-heart-line' },
      { class: 'icon-more-line' },
      { class: 'icon-time' },
      { class: 'icon-calendar' },
      { class: 'icon-version' },
      { class: 'icon-refresh-version' },
      { class: 'icon-edit-version' },
    ],
  },
  {
    title: '문서 데이터셋 아이콘',
    icons: [
      { class: 'icon-dataset' },
      { class: 'icon-vector' },
      { class: 'icon-search-quality' },
      { class: 'icon-datasource' },
    ],
  },
  {
    title: '데이터마트 아이콘',
    icons: [{ class: 'icon-ai-stars' }, { class: 'icon-server' }, { class: 'icon-schema' }],
  },
  {
    title: '파일 아이콘',
    icons: [
      { class: 'icon-file-pdf' },
      { class: 'icon-file-txt' },
      { class: 'icon-file-doc' },
      { class: 'icon-file-xlsx' },
      { class: 'icon-folder-close' },
      { class: 'icon-folder-open' },
    ],
  },
  {
    title: '대시보드 아이콘',
    icons: [
      { class: 'icon-resize-height' },
      { class: 'icon-dash-feedback' },
      { class: 'icon-dash-query' },
      { class: 'icon-dash-satisfaction' },
      { class: 'icon-dash-satisfied' },
      { class: 'icon-dash-dissatisfied' },
      { class: 'icon-dash-notice' },
      { class: 'icon-attach-file' },
    ],
  },
  {
    title: '회의록(Meeting) 단계 아이콘',
    icons: [
      { class: 'icon-meeting-mic' },
      { class: 'icon-meeting-generate' },
      { class: 'icon-meeting-edit' },
      { class: 'icon-meeting-save' },
      { class: 'icon-meeting-mail' },
      { class: 'icon-grid' },
      { class: 'icon-list' },
    ],
  },
  {
    title: '에디터 툴바 아이콘',
    icons: [{ class: 'icon-code' }],
  },
  {
    title: '기타 아이콘',
    icons: [
      { class: 'icon-plus-medium' },
      { class: 'icon-arrow-down-gray' },
      { class: 'icon-info' },
      { class: 'icon-mini-time' },
      { class: 'icon-check' },
      { class: 'icon-sliders' },
      { class: 'icon-trash-reset' },
      { class: 'icon-admin-reply-bubble' },
    ],
  },
]
</script>
