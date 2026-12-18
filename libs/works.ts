import type { CollectionEntry } from 'astro:content'
import type { Tumblr } from 'libs/@type/api/tumblr'
import { tags } from 'libs/tags'

type imageSizeType = { url: string; width: number; height: number }
export type workPhotoType = {
  caption: string
  original_size: imageSizeType
  alt_sizes?: imageSizeType[]
  optimized?: { src: string; srcSet: string }
}

export type workType = {
  id: string
  date: string
  tags: string[]
  photos: workPhotoType[]
  layout: 'default' | 'row' | 'column'
  mdxId?: string
  title?: string
  caption?: string
}

export const fromTumblr = (post: Tumblr.Post): workType => ({
  id: post.id_string,
  date: post.date.replace(' GMT', 'Z').replace(' ', 'T'),
  tags: post.tags,
  photos: post.tags.includes('s-o-l-p') ? post.photos.slice(-1) : (post.photos ?? []),
  layout: !post.photoset_layout ? 'default' : post.photos.length >= 4 ? 'column' : 'row',
  caption: post.caption,
})

export const mergeWorks = (posts: workType[], entries: CollectionEntry<'works'>[]) => {
  const local = entries
    .filter(({ data }) => !data.draft)
    .map(({ id, data }): workType => {
      // Why: 数字のみの既存 Tumblr URL と衝突させない。
      if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`Invalid MDX work ID: ${id}`)
      return {
        id: data.tumblrId ?? id,
        mdxId: id,
        title: data.title,
        date: data.date,
        tags: [data.category === 'personal' ? tags.personalWork : tags.commissionedWork],
        layout: data.layoutType === 'gallery' ? 'column' : 'row',
        photos: data.images.map(({ src, alt, width, height }) => ({
          caption: alt,
          original_size: { url: src, width, height },
        })),
      }
    })
  if (!local.length) return posts
  const pending = new Map<string, workType>()
  for (const work of local) {
    if (pending.has(work.id)) throw new Error(`Duplicate work ID: ${work.id}`)
    pending.set(work.id, work)
  }

  // Why: MDX の日付には時刻がないので、移行元の投稿時刻と同日内の順序を保つ。
  const merged = posts.map((post) => {
    const replacement = pending.get(post.id)
    if (!replacement) return post
    pending.delete(post.id)
    return { ...replacement, date: post.date }
  })
  return [...merged, ...pending.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}
