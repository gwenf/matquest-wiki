import { beforeEach, describe, expect, it, vi } from 'vitest'
import { config, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MoveDetailView from '@/views/MoveDetailView.vue'
import MoveVideos from '@/components/MoveVideos.vue'
import { useContentStore } from '@/stores/content'
import type { Move } from '@/types/content'

const params = { id: '' }
vi.mock('vue-router', () => ({ useRoute: () => ({ params, path: '/tabs/search/move/x' }) }))

const base: Move = {
  id: 'with-video', type: 'move', name: 'With video', aliases: [], moveType: 'sweep', position: 'closed-guard',
  category: 'guard', difficulty: 'fundamental', giNoGi: 'both', description: 'A move used by this test.',
  keyDetails: [], commonMistakes: [], relatedMoves: [],
  videos: [{ youtubeId: 'abcDEF12_-x', title: 'A lesson', channelId: 'UCaaaaaaaaaaaaaaaaaaaaaa', kind: 'tutorial', gi: 'both', verifiedOn: '2026-12-06' }],
}

function mountFor(id: string): ReturnType<typeof shallowMount> {
  params.id = id
  return shallowMount(MoveDetailView)
}

describe('move detail Watch section', () => {
  beforeEach(() => {
    config.global.renderStubDefaultSlot = true
    setActivePinia(createPinia())
    const content = useContentStore()
    content.moves = [base, { ...base, id: 'no-video', name: 'No video', videos: undefined }, { ...base, id: 'empty-video', name: 'Empty', videos: [] }]
  })

  it('shows the Watch section when a move has videos', () => {
    const watch = mountFor('with-video').findComponent(MoveVideos)
    expect(watch.exists()).toBe(true)
    expect(watch.props('videos')).toHaveLength(1)
  })

  it('hides the Watch section when a move has no videos', () => {
    expect(mountFor('no-video').findComponent(MoveVideos).exists()).toBe(false)
    expect(mountFor('empty-video').findComponent(MoveVideos).exists()).toBe(false)
  })
})
