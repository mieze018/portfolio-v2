import { Post } from 'components/Molecules/Post/Post'
import type { workType } from 'libs/works'

export const Posts = ({ posts, tag }: { posts: workType[]; tag: string }) => (
  <>
    {posts?.map((post) => {
      if (!post.tags.includes(tag)) return null
      return <Post post={post} key={post.id} />
    })}
  </>
)
