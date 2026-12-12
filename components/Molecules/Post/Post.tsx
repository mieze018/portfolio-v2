import { Photos } from 'components/Molecules/Post/Photos'
import { PostFooter } from 'components/Molecules/Post/PostFooter'
import { cva, tw } from 'libs/component-factory'
import type { workType } from 'libs/works'

// articleは直接cvaで定義
const articleVariants = cva(
  'flex flex-col items-center justify-center flex-wrap max-w-full lg:max-w-(--breakpoint-md) 2xl:max-w-(--breakpoint-lg) mx-auto px-[2.618vw] pb-64 min-h-g-61vh post-reveal-anim'
)

const PostCaption = tw('div', cva('mt-8 text-sm sm:text-base text-left w-full'))

const photoWrapperVariants = cva('mx-auto', {
  variants: {
    layout: {
      default: '',
      row: 'grid gap-y-4',
      column: 'flex flex-wrap justify-center max-w-full',
    },
  },
  defaultVariants: {
    layout: 'default',
  },
})

export const Post = ({ post }: { post: workType }) => {
  const isColumn = post.layout === 'column'
  return (
    <article className={articleVariants()}>
      <div
        className={photoWrapperVariants({
          layout: post.layout,
        })}
      >
        <Photos photos={post.photos} isColumn={isColumn} />
      </div>

      {post.title && <h2>{post.title}</h2>}
      {post.caption && (
        <PostCaption
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Tumblr のキャプションとリポジトリの MDX からビルドした HTML のみ表示する。
          dangerouslySetInnerHTML={{
            __html: post.caption,
          }}
        />
      )}
      <PostFooter postDate={post.date} idString={post.id} />
    </article>
  )
}
