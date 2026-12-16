import { expect, test } from '@playwright/test'

test('投稿の絞り込みと詳細へのリンクが動作する', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article')).toContainText('personal work')
  await expect(page.locator('article')).toBeVisible()
  await page.getByRole('link', { name: 'この投稿のパーマネントリンク' }).click()
  await expect(page).toHaveURL(/\/posts\/10001$/)
  await expect(page.locator('article')).toContainText('personal work')
  await expect(page.locator('article')).toBeVisible()
  await page.getByTestId('nav-link-/client_works').first().click()
  await expect(page).toHaveURL(/\/client_works$/)
  await expect(page.locator('article')).toHaveCount(2)
  await expect(page.locator('article').first()).toContainText('commissioned work')
  await expect(page.getByTestId('nav-link-/client_works').first()).toHaveAttribute(
    'aria-current',
    'page'
  )
})

test('投稿が画面に入るとスクロールに合わせてぼかしが消える', async ({ page }) => {
  await page.goto('/')
  const post = page.locator('article').first()
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))

  const scrollPostIntoView = (visibleFraction: number) =>
    post.evaluate((element, fraction) => {
      const rect = element.getBoundingClientRect()
      const entryDistance = Math.min(rect.height, innerHeight)
      window.scrollTo({
        top: scrollY + rect.top - innerHeight + entryDistance * fraction,
        behavior: 'instant',
      })
    }, visibleFraction)

  const blur = () =>
    post.evaluate((element) => {
      const match = getComputedStyle(element).filter.match(/blur\(([\d.]+)px\)/)
      return match ? Number(match[1]) : 0
    })

  await scrollPostIntoView(0.05)
  await expect.poll(blur).toBeGreaterThan(8)
  await scrollPostIntoView(0.5)
  await expect.poll(blur).toBe(0)
})

test('画像モーダルが開閉し、URL とスクロール位置を保つ', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page
    .locator('astro-island')
    .evaluate((island) =>
      island.hasAttribute('ssr')
        ? new Promise<void>((resolve) =>
            island.addEventListener('astro:hydrate', () => resolve(), { once: true })
          )
        : undefined
    )
  const image = page.locator('article button').first()
  await image.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => window.scrollY)
  await image.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page).toHaveURL(/#closeup$/)
  await expect(page.getByRole('dialog').locator('img')).toHaveJSProperty('naturalWidth', 1200)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page).not.toHaveURL(/#closeup$/)
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(10)
  expect(errors).toEqual([])
})

test('ブラウザの「進む」で同じ作品の拡大表示が復元される', async ({ page }) => {
  await page.goto('/about')
  await page.getByTestId('nav-link-/').first().click()
  const dialog = page.getByRole('dialog')
  await page.locator('article button').first().click()
  await expect(dialog).toBeVisible()
  const image = await dialog.locator('img').evaluate((element: HTMLImageElement) => element.src)

  await page.goBack()
  await expect(page).toHaveURL(/\/about$/)
  await expect(dialog).toBeHidden()
  await expect(page.locator('article')).toHaveCount(0)
  await page.goForward()
  await expect(page.locator('article')).toBeVisible()
  await expect(dialog.locator('img')).toHaveJSProperty('src', image)
  await expect(page).toHaveURL(/\/#closeup$/)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page).not.toHaveURL(/#closeup$/)
})

test('MDX 本文を一覧と詳細の両方でキャプションとして表示する', async ({ page }) => {
  await page.goto('/client_works')
  const work = page.locator('article').filter({ hasText: 'MDX gallery' })
  await expect(work.getByRole('img')).toHaveCount(2)
  await expect(work.getByText('水面に映る光を描きました。')).toBeVisible()
  await work.getByRole('link', { name: 'この投稿のパーマネントリンク' }).click()
  await expect(page).toHaveURL(/\/posts\/sample-work$/)
  await expect(work.getByText('水面に映る光を描きました。')).toBeVisible()
  await page.reload()
  await expect(work.getByText('水面に映る光を描きました。')).toBeVisible()
})
