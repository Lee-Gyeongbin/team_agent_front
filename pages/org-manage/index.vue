<template>
  <div class="org-manage-index wide-center">
    <div class="org-manage-header">
      <div class="org-manage-header-actions">
        <UiButton
          class="role-excel-button"
          variant="outline"
          size="md"
          @click="handleDownloadOrgExcel"
        >
          <template #icon-left><img :src="excelIcon" class="role-excel-icon" alt="" /></template>
          엑셀다운로드
        </UiButton>
        <UiButton
          class="role-excel-button"
          variant="outline"
          size="md"
          @click="openExcelUploadModal"
        >
          <template #icon-left><img :src="excelIcon" class="role-excel-icon" alt="" /></template>
          엑셀업로드
        </UiButton>
        <div class="org-manage-header-search">
          <UiInput
            v-model="searchKeyword"
            type="search"
            placeholder="조직/팀원 검색"
          />
        </div>
        <UiButton
          variant="ghost"
          size="md"
          @click="handleRefreshOrgManage"
        >
          <template #icon-left>
            <UiIcon name="refresh-cw" size="16" />
          </template>
          새로고침
        </UiButton>
      </div>
    </div>
    <div class="org-manage-split">
      <OrgManageOrgTreePanel :search-keyword="searchKeyword" />
      <OrgManageMemberPanel
        :selected-org-id="selectedOrgId"
        :selected-org-name="selectedOrgName"
        :org-user-list="filteredOrgUserList"
        :is-loading="orgUserListLoading"
        :error-message="orgUserErrorMessage"
        @retry="onRetryOrgUserList"
      />
    </div>
    <OrgManageExcelUploadModal
      :is-open="isExcelUploadModalOpen"
      @close="closeExcelUploadModal"
    />
  </div>
</template>

<script setup lang="ts">
import excelIcon from '~/assets/icons/svg/xlsx_icon.svg'
import { UiButton, UiIcon, UiInput } from '@leechanyong/ispark-ui'
import { computed, ref } from 'vue'
import OrgManageExcelUploadModal from '~/components/org-manage/OrgManageExcelUploadModal.vue'
import OrgManageMemberPanel from '~/components/org-manage/OrgManageMemberPanel.vue'
import OrgManageOrgTreePanel from '~/components/org-manage/OrgManageOrgTreePanel.vue'

definePageMeta({ layout: 'default' })

const {
  selectedOrgId,
  orgList,
  orgUserList,
  orgUserListLoading,
  orgUserErrorMessage,
  handleRefreshOrgManage,
  handleFetchOrgUserList,
  handleDownloadOrgExcel,
} = useOrgManageStore()

const searchKeyword = ref('')
const isExcelUploadModalOpen = ref(false)

const openExcelUploadModal = (): void => {
  isExcelUploadModalOpen.value = true
}

const closeExcelUploadModal = (): void => {
  isExcelUploadModalOpen.value = false
}

const selectedOrgName = computed(() => {
  if (selectedOrgId.value == null) return ''
  return orgList.value.find((o) => o.orgId === selectedOrgId.value)?.orgNm ?? ''
})

const filteredOrgUserList = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword) return orgUserList.value
  return orgUserList.value.filter((member) => {
    const userNm = String(member.userNm ?? '').toLowerCase()
    const userId = String(member.userId ?? '').toLowerCase()
    const email = String(member.email ?? '').toLowerCase()
    return userNm.includes(keyword) || userId.includes(keyword) || email.includes(keyword)
  })
})

const onRetryOrgUserList = (): void => {
  const id = selectedOrgId.value
  if (id) void handleFetchOrgUserList(id)
}

onMounted(() => {
  void handleRefreshOrgManage()
})
</script>
