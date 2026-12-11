import { expect, test } from '@playwright/test'
import { Window } from 'happy-dom'

test('各ルートのHTMLを直接配信し、プレビューを検索対象にしない', async ({ request }) => {
  for (const path of [
    '/',
    '/works',
    '/client_works',
    '/about',
    '/contact',
    '/privacy_policy',
    '/posts/10001',
    '/posts/10002',
  ]) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    const window = new Window({
      settings: {
        disableJavaScriptEvaluation: true,
        disableJavaScriptFileLoading: true,
        disableCSSFileLoading: true,
      },
    })
    try {
      const document = new window.DOMParser().parseFromString(await response.text(), 'text/html')
      expect(document.querySelector('h1')?.textContent).toContain('mieze illustration')
      expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
        'noindex, nofollow'
      )
      expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        `https://www.mieze018.net${path}`
      )
    } finally {
      await window.happyDOM.close()
    }
  }
})

test('JavaScript が無効でも作品とナビゲーションを表示する', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('http://127.0.0.1:4321/')
  await expect(page.locator('article')).toContainText('personal work')
  await expect(page.locator('article')).toBeVisible()
  await expect(page.locator('article img')).toHaveJSProperty('naturalWidth', 1200)
  // Why: JS 無効でも動く標準リンクを検証し、スクロール連動で動くヘッダーを避ける。
  await page.getByRole('contentinfo').getByTestId('nav-link-/about').click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { name: 'mieze illustration' })).toBeVisible()
  await context.close()
})

test('実績のある About ページを hydration エラーなく表示する', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/about')
  await expect(page.getByText('『Migration preview book』')).toBeVisible()
  await page
    .locator('astro-island')
    .evaluate((island) =>
      island.hasAttribute('ssr')
        ? new Promise<void>((resolve) =>
            island.addEventListener('astro:hydrate', () => resolve(), { once: true })
          )
        : undefined
    )
  await expect(page.getByText('『Migration preview book』')).toBeVisible()
  expect(errors).toEqual([])
})
