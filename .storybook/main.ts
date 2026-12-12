import { fileURLToPath } from 'node:url'
import type { StorybookConfig } from '@storybook/react-vite'

const config: StorybookConfig = {
  stories: ['../components/**/*.mdx', '../components/**/*.stories.@(js|jsx|ts|tsx)'],
  features: { experimentalComponentsManifest: true },
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-a11y',
    '@storybook/addon-mcp',
    '@chromatic-com/storybook',
    'storybook-addon-pseudo-states',
    '@storybook/addon-docs',
    '@storybook/addon-vitest',
  ],
  framework: { name: '@storybook/react-vite', options: {} },
  viteFinal: async (config) => {
    config.define ??= {}
    config.define['import.meta.env.PUBLIC_CONTACT_EMAIL'] = JSON.stringify('contact@example.com')
    config.resolve ??= {}
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      'libs/hooks/useCloudflareContact': fileURLToPath(
        new URL('./useCloudflareContact.mock.ts', import.meta.url)
      ),
      libs: fileURLToPath(new URL('../libs', import.meta.url)),
      components: fileURLToPath(new URL('../components', import.meta.url)),
    }
    return config
  },
  staticDirs: ['../public', { from: './images', to: '/story-images' }],
}
export default config
