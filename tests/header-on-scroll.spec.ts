import { expect, test } from '@playwright/test'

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
