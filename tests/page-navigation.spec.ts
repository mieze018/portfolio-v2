import { expect, test } from '@playwright/test'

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

test('Works をスクロールした位置から About に移ると本文の先頭を表示する', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('astro-island')).not.toHaveAttribute('ssr', '')
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)

  await page.getByTestId('nav-link-/about').first().click()
  await expect(page).toHaveURL('/about')
  const contents = page.locator('section.relative').filter({ hasText: 'Migration preview book' })
  await expect(contents).toHaveCSS('opacity', '1')
  await expect
    .poll(() => contents.evaluate((section) => Math.abs(section.getBoundingClientRect().top)))
    .toBeLessThan(50)
})
