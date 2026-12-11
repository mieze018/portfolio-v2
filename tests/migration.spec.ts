import { expect, test } from '@playwright/test'

test('全ページを直アクセスでき、プレビューは検索対象にしない', async ({ page }) => {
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
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: 'mieze illustration' })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow'
    )
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://www.mieze018.net${path === '/' ? '/' : path}`
    )
  }
})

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
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article')).toContainText('commissioned work')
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

for (const width of [390, 1200]) {
  test(`スクロールに合わせてタイトルとナビの見え方が変わる（幅 ${width}px）`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '')
    const title = page.locator('.fade-outer-anim').first()
    const nav = page.locator('.nav-scroll-anim').first()
    const scrollTo = (top: number) =>
      page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top)

    await scrollTo(0)
    await expect(title).toHaveCSS('opacity', '1')
    // 画面高の 23% で完了するので、92px はアニメーションの中間地点。
    await scrollTo(92)
    await expect(title).toHaveCSS('opacity', '0.5')
    await expect(nav).toHaveCSS(
      'filter',
      width >= 768 ? 'brightness(1.07) blur(0.5px)' : 'brightness(1.07)'
    )
    await scrollTo(200)
    await expect(title).toHaveCSS('opacity', '0')
    await expect(nav).toHaveCSS(
      'filter',
      width >= 768 ? 'brightness(1.14) blur(1px)' : 'brightness(1.14)'
    )
  })
}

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

test('ページ遷移後のコンテンツ位置とブラウザバックが動作する', async ({ page }) => {
  await page.goto('/contact')
  await page.getByTestId('nav-link-/about').first().click()
  await expect(page).toHaveURL(/\/about$/)
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const section = document.querySelector('section.relative')
        return Math.abs(section?.getBoundingClientRect().top || 0)
      })
    )
    .toBeLessThan(50)
  await page.goBack()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(page.getByText('Migration preview only.')).toBeVisible()
})

test('Contact のフッターから Works に戻ると作品一覧の先頭までスクロールする', async ({ page }) => {
  await page.goto('/contact')
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '')

  const worksLink = page.getByRole('contentinfo').getByRole('link', { name: 'Works', exact: true })
  await worksLink.scrollIntoViewIfNeeded()
  const footerScrollY = await page.evaluate(() => window.scrollY)
  await worksLink.click()

  await expect(page).toHaveURL('/')
  const works = page.locator('section').filter({ has: page.locator('article') })
  await expect(works).toContainText('personal work')
  await expect(works).toHaveCSS('opacity', '1')
  await expect
    .poll(() => works.evaluate((section) => Math.abs(section.getBoundingClientRect().top)))
    .toBeLessThan(50)
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(footerScrollY)
})

test('リンク遷移のフェードアウト中は表示位置を保つ', async ({ page }) => {
  await page.goto('/about')
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)

  const scroll = await page.evaluate(() => {
    const before = window.scrollY
    return new Promise<{ before: number; after: number }>((resolve) => {
      document.addEventListener(
        'astro:after-swap',
        () => {
          requestAnimationFrame(() => resolve({ before, after: window.scrollY }))
        },
        { once: true }
      )
      document.querySelector<HTMLAnchorElement>('a[href="/contact"]')?.click()
    })
  })
  expect(Math.abs(scroll.after - scroll.before)).toBeLessThan(10)
  await expect(page.getByText('Migration preview only.')).toBeVisible()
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

test('遷移先の本文が途中の透明度を経て表示される', async ({ page }) => {
  await page.goto('/contact')
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '')

  const sawFadeIn = await page.evaluate(async () => {
    const started = performance.now()
    document.querySelector<HTMLAnchorElement>('a[href="/about"]')?.click()
    while (performance.now() - started < 3000) {
      await new Promise(requestAnimationFrame)
      const section = document.querySelector('section.relative')
      if (
        location.pathname !== '/about' ||
        !section ||
        !section.textContent?.includes('Migration preview book')
      ) {
        continue
      }
      const opacity = Number(getComputedStyle(section).opacity)
      if (opacity > 0 && opacity < 1) {
        return true
      }
    }
    return false
  })
  expect(sawFadeIn).toBe(true)
  await expect(page.locator('section.relative').first()).toHaveCSS('opacity', '1')
})

test('トップの Works は本文が消えてから作品一覧の先頭へ移動する', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '')
  const opacityAtScroll = await page.evaluate(async () => {
    const works = document.querySelector<HTMLAnchorElement>('a[data-testid="nav-link-/"]')
    const section = document.querySelector<HTMLElement>('section.relative')
    if (!works || !section) throw new Error('Works navigation or content was not found')

    return new Promise<string>((resolve, reject) => {
      const scroll = section.scrollIntoView.bind(section)
      const timeout = setTimeout(() => reject(new Error('Works did not scroll')), 3000)
      section.scrollIntoView = (options) => {
        clearTimeout(timeout)
        resolve(getComputedStyle(section).opacity)
        scroll(options)
      }
      works.click()
    })
  })
  expect(opacityAtScroll).toBe('0')
  await expect(page.locator('section.relative').first()).toHaveCSS('opacity', '1')
  await expect(page).toHaveURL('/')
})
