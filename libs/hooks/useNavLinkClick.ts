import { useAtomValue } from 'jotai'
import { contentsWrapperState } from 'libs/states/atoms'
import type { MouseEvent } from 'react'

const worksFadeId = 'works-navigation-fade'

const fadeToWorks = async (section: HTMLElement) => {
  if (section.getAnimations().some((animation) => animation.id === worksFadeId)) return

  const fadeOut = section.animate([{ opacity: 1 }, { opacity: 0 }], {
    id: worksFadeId,
    duration: 200,
    easing: 'ease-in',
    fill: 'forwards',
  })

  try {
    await fadeOut.finished
    if (!section.isConnected) return

    section.scrollIntoView({ behavior: 'instant' })
    const fadeIn = section.animate([{ opacity: 0 }, { opacity: 1 }], {
      id: worksFadeId,
      duration: 400,
      easing: 'ease-out',
    })
    fadeOut.cancel()
    await fadeIn.finished
  } finally {
    fadeOut.cancel()
  }
}

export const useNavLinkClick = (pathname: string) => {
  const contentsWrapper = useAtomValue(contentsWrapperState)

  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.currentTarget.pathname !== pathname ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return

    event.preventDefault()
    if (!contentsWrapper) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (pathname !== '/' || reduceMotion) {
      contentsWrapper.scrollIntoView({ behavior: 'instant' })
      return
    }

    void fadeToWorks(contentsWrapper).catch((error) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) console.error(error)
    })
  }
}
