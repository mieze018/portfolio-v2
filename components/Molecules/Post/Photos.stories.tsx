import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Tumblr } from 'libs/@type/api/tumblr'
import { Photos } from './Photos'

const meta: Meta<typeof Photos> = {
  component: Photos,
  parameters: {
    chromatic: { disableSnapshot: true },
  },
}
export default meta
type Story = StoryObj<typeof Photos>

const testImage1 = './story-images/1-400x300.jpg'
const testImage2 = './story-images/2-400x300.jpg'
const testImage3 = './story-images/3-400x300.jpg'

const mockPhotos: Tumblr.Photo[] = [
  {
    caption: '',
    original_size: {
      url: testImage1,
      width: 400,
      height: 300,
    },
    alt_sizes: [],
  },
  {
    caption: '',
    original_size: {
      url: testImage2,
      width: 400,
      height: 300,
    },
    alt_sizes: [],
  },
  {
    caption: '',
    original_size: {
      url: testImage3,
      width: 400,
      height: 300,
    },
    alt_sizes: [],
  },
]

export const Default: Story = {
  args: {
    photos: mockPhotos,
  },
}

export const ColumnLayout: Story = {
  args: {
    photos: mockPhotos,
    isColumn: true,
  },
}

export const ShowOnlyLastPhoto: Story = {
  args: {
    photos: mockPhotos,
    isShowOnlyLastPhoto: true,
  },
}

export const SinglePhoto: Story = {
  args: {
    photos: [mockPhotos[0]],
  },
}
