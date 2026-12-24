<template>
  <div
    class="com-setting-section"
    :class="{ 'is-collapsed': isCollapsed }"
  >
    <div
      class="com-setting-section-header"
      @click="isCollapsed = !isCollapsed"
    >
      <span class="com-setting-section-title">사용 대상</span>
      <span class="com-setting-section-arrow">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
        >
          <path
            d="M4 10l4-4 4 4"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
    </div>

    <div class="com-setting-section-body">
      <div class="com-setting-field-row is-top">
        <div class="llm-role-permissions">
          <UiTable
            v-if="roleOptions.length"
            class="llm-role-table"
            :columns="columns"
            :data="roleOptions"
          >
            <template #header-allowed>
              <UiCheckbox
                label="사용가능"
                :model-value="isAllSelected"
                @update:model-value="onToggleAll($event === true)"
              />
            </template>
            <template #cell-allowed="{ row }">
              <UiCheckbox
                :label="`${(row as RoleItem).roleName} 사용가능`"
                label-hidden
                :disabled="(row as RoleItem).roleId === LLM_ADMIN_ROLE_ID"
                :model-value="selected.has((row as RoleItem).roleId)"
                @update:model-value="onToggle((row as RoleItem).roleId, $event === true)"
              />
            </template>
          </UiTable>
          <UiEmpty
            v-else
            title="권한그룹 목록을 불러올 수 없습니다."
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiCheckbox, UiEmpty, UiTable } from '@leechanyong/ispark-ui'
import { LLM_ADMIN_ROLE_ID } from '~/types/llm'
import type { RoleItem } from '~/types/role-manage'
import type { TableColumn } from '~/types/table'

interface Props {
  /** 사용 가능한 권한그룹 ID (쉼표 구분) */
  modelValue: string
  roleOptions: RoleItem[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const isCollapsed = ref(true)

const columns: TableColumn[] = [
  { key: 'roleName', label: '권한그룹', align: 'left', headerAlign: 'center' },
  { key: 'allowed', label: '사용가능', width: '100px', align: 'center', headerAlign: 'center' },
]

// 관리자 그룹은 항상 포함한다
const selected = computed(
  () =>
    new Set([
      LLM_ADMIN_ROLE_ID,
      ...props.modelValue
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean),
    ]),
)

const isAllSelected = computed(
  () => props.roleOptions.length > 0 && props.roleOptions.every((role) => selected.value.has(role.roleId)),
)

const onToggle = (roleId: string, checked: boolean) => {
  const next = new Set(selected.value)
  if (checked) next.add(roleId)
  else next.delete(roleId)
  next.add(LLM_ADMIN_ROLE_ID)
  emit('update:modelValue', [...next].join(','))
}

const onToggleAll = (checked: boolean) => {
  const next = new Set(checked ? props.roleOptions.map((role) => role.roleId) : [])
  next.add(LLM_ADMIN_ROLE_ID)
  emit('update:modelValue', [...next].join(','))
}
</script>

<style lang="scss" scoped>
// 메뉴관리 권한그룹 표(MenuDetailForm .menu-role-table)와 같은 모양
.llm-role-permissions {
  flex: 1;
  min-width: 0;
}

.llm-role-table {
  width: 100%;

  :deep(.ui-table) {
    width: 100%;

    th,
    td {
      font-size: $font-size-base;
    }

    tbody td {
      height: 40px;
      padding-block: 6px;
    }
  }

  :deep(.ui-checkbox) {
    align-items: center;
    vertical-align: middle;
  }

  :deep(.ui-checkbox-label) {
    font-size: $font-size-base;
  }

  :deep(thead th),
  :deep(thead .ui-checkbox-label) {
    font-weight: 700;
    text-align: center;
  }

  :deep(.ui-checkbox-box) {
    width: 15px;
    height: 15px;
    margin-top: 0;
  }
}
</style>
