<template>
  <div class="chat-policy-filter-keyword">
    <!-- 타이틀 -->
    <div class="chat-policy-filter-keyword-title">
      {{ title }} <strong>({{ keywords.length }}개)</strong>
    </div>

    <!-- 카드 박스 -->
    <div class="chat-policy-filter-keyword-box">
      <!-- 입력 -->
      <div class="chat-policy-filter-keyword-input">
        <UiInput
          v-model="inputValue"
          :placeholder="placeholder"
          size="sm"
          @keyup.enter="onAdd"
        />
        <UiButton
          variant="primary-line"
          size="md"
          @click="onAdd"
        >
          추가
        </UiButton>
      </div>

      <!-- 태그 목록 -->
      <div
        v-if="keywords.length"
        class="chat-policy-filter-keyword-tags"
      >
        <span
          v-for="(item, index) in keywords"
          :key="item.wordId"
          class="chat-policy-filter-tag"
        >
          {{ item.word }}
          <button
            class="chat-policy-filter-tag-close"
            @click="onRemove(index)"
          >
            <UiIcon
              name="x"
              size="12"
            />
          </button>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiButton, UiIcon, UiInput } from '@leechanyong/ispark-ui'
import type { ChatPolicyBanWord } from '~/types/chat-policy'

interface Props {
  title: string
  keywords: ChatPolicyBanWord[]
  placeholder?: string
  wordType: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '단어를 입력하세요',
})

const emit = defineEmits<{
  'update:keywords': [keywords: ChatPolicyBanWord[]]
}>()

const inputValue = ref('')

const onAdd = () => {
  const value = inputValue.value.trim()
  if (!value) return
  if (props.keywords.some((item) => item.word === value)) return

  const newItem: ChatPolicyBanWord = {
    wordId: '',
    word: value,
    wordType: props.wordType,
    useYn: 'Y',
    createDt: '',
  }
  emit('update:keywords', [...props.keywords, newItem])
  inputValue.value = ''
}

const onRemove = (index: number) => {
  const updated = [...props.keywords]
  updated.splice(index, 1)
  emit('update:keywords', updated)
}
</script>
