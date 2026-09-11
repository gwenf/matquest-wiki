import { useRoute } from 'vue-router'
import type { ContentItem } from '@/types/content'

/**
 * Detail routes are duplicated under each tab so the tab bar persists. This
 * works out which tab you are currently in and builds links that stay in it.
 */
export function useContentLinks(): {
  linkTo: (item: ContentItem) => string
  moveLink: (id: string) => string
} {
  const route = useRoute()

  const tab = (): string => {
    const path = route.path
    if (path.startsWith('/tabs/favorites')) return 'favorites'
    if (path.startsWith('/tabs/routines')) return 'routines'
    return 'search'
  }

  const moveLink = (id: string): string => {
    // The routines tab has no move detail route; send those to the search tab.
    const base = tab() === 'routines' ? 'search' : tab()
    return `/tabs/${base}/move/${id}`
  }

  const linkTo = (item: ContentItem): string =>
    item.type === 'move' ? moveLink(item.id) : `/tabs/${tab()}/drill/${item.id}`

  return { linkTo, moveLink }
}
