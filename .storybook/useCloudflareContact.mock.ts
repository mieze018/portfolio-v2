import type { FormEvent } from 'react'

// Storybook では外部の認証スクリプトを読み込まず、実際の送信も行わない。
export const useCloudflareContact = () => ({
  state: { submitting: false, succeeded: false },
  error: '',
  container: null,
  handleSubmit: (event: FormEvent<HTMLFormElement>) => event.preventDefault(),
})
