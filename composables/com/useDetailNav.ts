import type { ComputedRef, Ref } from 'vue'

interface DetailNavOptions<T> {
  /** 현재 페이지 목록 */
  list: Ref<T[]>
  currentPage: Ref<number>
  totalPages: Ref<number> | ComputedRef<number>
  /** 상세에 열려 있는 글 ID */
  selectedId: () => string | null | undefined
  getId: (item: T) => string
  /** currentPage 기준으로 목록 다시 조회 */
  reloadList: () => Promise<void>
  openDetail: (item: T) => Promise<void>
}

/**
 * 상세 드로어 이전글·다음글 — 목록 순서(최신 글이 위) 기준. 이전글은 목록에서 위 행, 다음글은 아래 행.
 * 페이지 끝이면 옆 페이지를 불러와 넘어가고, 목록에 없는 글(알림으로 연 글 등)은 이동하지 않는다.
 */
export const useDetailNav = <T>(options: DetailNavOptions<T>) => {
  const { list, currentPage, totalPages } = options

  const selectedIndex = computed(() => list.value.findIndex((item) => options.getId(item) === options.selectedId()))

  const hasPrev = computed(() => selectedIndex.value > 0 || (selectedIndex.value === 0 && currentPage.value > 1))
  const hasNext = computed(
    () =>
      selectedIndex.value >= 0 && (selectedIndex.value < list.value.length - 1 || currentPage.value < totalPages.value),
  )

  const onMove = async (step: -1 | 1) => {
    if (step < 0 ? !hasPrev.value : !hasNext.value) return
    const target = selectedIndex.value + step
    if (target >= 0 && target < list.value.length) {
      await options.openDetail(list.value[target])
      return
    }
    // 페이지 경계 — 옆 페이지의 마지막(이전글) 또는 첫(다음글) 글을 연다
    currentPage.value += step
    await options.reloadList()
    const item = step < 0 ? list.value[list.value.length - 1] : list.value[0]
    if (item) await options.openDetail(item)
  }

  return { hasPrev, hasNext, onMove }
}
