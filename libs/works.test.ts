import type { CollectionEntry } from 'astro:content'
import { fixtureContent } from 'libs/test/fixtureContent'
import { mergeWorks } from 'libs/works'
import { expect, it } from 'vitest'

const entry = (id: string, draft = false): CollectionEntry<'works'> => ({
  id,
  collection: 'works',
  data: {
    title: 'Sample',
    category: 'personal',
    date: '2026-11-01',
    layoutType: 'stack',
    images: [{ src: '/art.png', width: 800, height: 600, alt: 'Sample' }],
    draft,
  },
})

it('公開作品だけを日付順にまとめ、同日の既存投稿順を保つ', () => {
  const posts = mergeWorks(fixtureContent.posts, [entry('private', true), entry('new')])
  expect(posts.map((post) => post.id)).toEqual(['new', '10001', '10002'])
})

it('Tumblr と衝突する数字の作品 ID を拒否する', () => {
  expect(() => mergeWorks([], [entry('10001')])).toThrow('10001')
})
