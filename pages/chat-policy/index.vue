<template>
  <div class="chat-policy-page">
    <div class="chat-policy-page-body wide-center">
      <div class="com-list-header">
        <div class="com-list-header-left">
          <h2 class="com-list-title">챗봇 사용 정책</h2>
          <p class="com-list-desc">챗봇 사용에 대한 사용 한도와 금지어·필터링 정책을 관리합니다.</p>
        </div>
        <div class="chat-policy-header-actions">
          <UiButton
            variant="outline"
            size="md"
            @click="onCancel"
          >
            취소
          </UiButton>
          <UiButton
            variant="primary"
            size="md"
            @click="onSave"
          >
            저장
          </UiButton>
        </div>
      </div>

      <div
        class="chat-policy-panel"
        data-aos="fade-up"
      >
        <ChatPolicyLimit v-model="limitForm" />
        <ChatPolicyFilter v-model="filterForm" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiButton } from '@leechanyong/ispark-ui'
import AOS from 'aos'
import type { ChatPolicyBanWord, ChatPolicyContentPolicy, ChatPolicyFilterData } from '~/types/chat-policy'

const { filterData, limitData, handleSelectFilterData, handleSelectLimitData, handleSavePolicy } = useChatPolicyStore()

const cloneLimit = () => ({ ...limitData.value })

const cloneFilter = (): ChatPolicyFilterData => ({
  inputBanWords: (filterData.value.inputBanWords ?? []).map((w: ChatPolicyBanWord) => ({ ...w })),
  outputBanWords: (filterData.value.outputBanWords ?? []).map((w: ChatPolicyBanWord) => ({ ...w })),
  policies: (filterData.value.policies ?? []).map((p: ChatPolicyContentPolicy) => ({ ...p })),
})

// 조회한 limitId를 저장에 함께 보내야 같은 행이 갱신된다
const limitForm = ref(cloneLimit())
const filterForm = ref(cloneFilter())

// 입력칸은 숫자를 문자열로 돌려줄 수 있어 문자열로 비교
const isLimitChanged = () =>
  String(limitForm.value.dayUserLmt) !== String(limitData.value.dayUserLmt) ||
  String(limitForm.value.monOrgLmt) !== String(limitData.value.monOrgLmt)

const isFilterChanged = () => JSON.stringify(filterForm.value) !== JSON.stringify(cloneFilter())

const resetForms = () => {
  limitForm.value = cloneLimit()
  filterForm.value = cloneFilter()
}

// 바뀐 내용이 있을 때만 확인 후 되돌린다
const onCancel = () => {
  if (!isLimitChanged() && !isFilterChanged()) return

  openConfirm({
    title: '변경 취소',
    message: '저장하지 않은 변경 내용이 사라집니다. 취소하시겠습니까?',
    onConfirm: resetForms,
  })
}

// 바뀐 설정만 저장하고, 저장에 성공한 쪽만 화면 값을 다시 채운다
const onSave = () => {
  handleSavePolicy({
    limit: isLimitChanged() ? limitForm.value : undefined,
    filter: isFilterChanged() ? filterForm.value : undefined,
    onLimitSaved: () => (limitForm.value = cloneLimit()),
    onFilterSaved: () => (filterForm.value = cloneFilter()),
  })
}

onMounted(async () => {
  nextTick(() => {
    AOS.refresh()
  })
  await Promise.all([handleSelectLimitData(), handleSelectFilterData()])
  resetForms()
})
</script>
