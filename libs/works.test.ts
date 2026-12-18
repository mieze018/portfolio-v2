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

it('移行した作品は元の URL と掲載順を維持し、本文は MDX から取得する', () => {
  const migrated = entry('migrated')
  migrated.data.tumblrId = '10002'
  migrated.data.category = 'commissioned'
  const posts = mergeWorks(fixtureContent.posts, [migrated])
  expect(posts.map((post) => post.id)).toEqual(['10001', '10002'])
  expect(posts[1]).toMatchObject({ mdxId: 'migrated', date: fixtureContent.posts[1].date })
  expect(posts[1].photos[0].original_size.url).toBe('/art.png')
  migrated.data.draft = true
  expect(mergeWorks(fixtureContent.posts, [migrated])).toEqual(fixtureContent.posts)
})

it('同じ Tumblr ID を複数の公開作品に指定できない', () => {
  const works = [entry('a'), entry('b')]
  for (const work of works) work.data.tumblrId = '10001'
  expect(() => mergeWorks(fixtureContent.posts, works)).toThrow('Duplicate work ID: 10001')
})
