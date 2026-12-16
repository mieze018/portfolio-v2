import type { Meta, StoryObj } from '@storybook/react-vite'
import { Post as PostPage } from 'components/Molecules/Post/Post'
import { Default as PostDefault } from 'components/Molecules/Post/Post.stories'
import type { workType } from 'libs/works'

const meta: Meta<typeof PostPage> = {
  component: PostPage,
  parameters: {
    chromatic: { pauseAnimationAtEnd: false },
  },
  tags: ['motion'],
}
export default meta
type Story = StoryObj<typeof PostPage>

export const Default: Story = {
  args: {
    post: PostDefault.args?.post as workType,
  },
}

export const Mobile: Story = {
  ...Default,
  globals: {
    viewport: { value: 'mobile1', isRotated: false },
  },
}
