import { fireEvent, render } from '@testing-library/react'
import { createStore, Provider } from 'jotai'
import { contentsWrapperState } from 'libs/states/atoms'
import { afterEach, expect, it, vi } from 'vitest'
import { useNavLinkClick } from './useNavLinkClick'

afterEach(() => vi.restoreAllMocks())

const TestLink = ({ href }: { href: string }) => {
  const onClick = useNavLinkClick('/')
  return (
    <a href={href} onClick={onClick}>
      Works
    </a>
  )
}

const setup = (href = '/', reducedMotion = false) => {
  const section = document.createElement('section')
  const scrollIntoView = vi.fn()
  const animate = vi.fn()
  const getAnimations = vi.fn(() => [])
  Object.assign(section, { scrollIntoView, animate, getAnimations })
  const store = createStore()
  store.set(contentsWrapperState, section)
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: reducedMotion } as MediaQueryList)
  const view = render(
    <Provider store={store}>
      <TestLink href={href} />
    </Provider>
  )
  view.container.append(section)
  return { link: view.getByRole('link'), scrollIntoView, animate }
}

it('フェードアウト完了後にスクロールしてフェードインする', async () => {
  const { link, scrollIntoView, animate } = setup()
  const fadeOut = Promise.withResolvers<void>()
  animate.mockReturnValueOnce({ finished: fadeOut.promise, cancel: vi.fn() })
  animate.mockReturnValueOnce({ finished: Promise.resolve() })

  expect(fireEvent.click(link)).toBe(false)
  expect(animate).toHaveBeenCalledTimes(1)
  expect(scrollIntoView).not.toHaveBeenCalled()

  fadeOut.resolve()
  await fadeOut.promise
  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'instant' })
  expect(animate).toHaveBeenNthCalledWith(
    2,
    [{ opacity: 0 }, { opacity: 1 }],
    expect.objectContaining({ duration: 400 })
  )
  expect(scrollIntoView.mock.invocationCallOrder[0]).toBeLessThan(
    animate.mock.invocationCallOrder[1] ?? 0
  )
})

it('動きを減らす設定ではフェードなしで移動する', () => {
  const { link, scrollIntoView, animate } = setup('/', true)
  expect(fireEvent.click(link)).toBe(false)
  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'instant' })
  expect(animate).not.toHaveBeenCalled()
})

it.each([
  ['/about', {}],
  ['/', { metaKey: true }],
] as const)('通常のリンク操作をブラウザに任せる (%s, %j)', (href, modifiers) => {
  const { link, animate, scrollIntoView } = setup(href)
  expect(fireEvent.click(link, modifiers)).toBe(true)
  expect(animate).not.toHaveBeenCalled()
  expect(scrollIntoView).not.toHaveBeenCalled()
})
