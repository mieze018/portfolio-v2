import { cva } from 'class-variance-authority'
import { useAtomValue } from 'jotai'
import { contentsWrapperState } from 'libs/states/atoms'
import { usePathname } from 'libs/usePathname'

const spanVariants = cva(
  'inline-block cursor-pointer mix-blend-multiply group-hover:underline group-active:underline xs:tracking-widest [word-spacing:-0.2em]',
  {
    variants: {
      isCurrent: {
        true: 'underline hover:text-secondary',
        false: '',
      },
    },
    defaultVariants: {
      isCurrent: false,
    },
  }
)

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

export const NavLinks = ({
  routes,
}: {
  routes: {
    name: string
    pathname: string
  }[]
}) => {
  const pathname = usePathname()
  const contentsWrapper = useAtomValue(contentsWrapperState)
  return (
    <>
      {routes.map((route) => {
        const isLinkToCurrentPath = pathname === route.pathname
        return (
          <a
            href={route.pathname}
            key={route.pathname}
            className="group"
            aria-current={isLinkToCurrentPath ? 'page' : undefined}
            onClick={(event) => {
              if (
                isLinkToCurrentPath &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.button === 0
              ) {
                event.preventDefault()
                const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
                if (!contentsWrapper) return
                if (route.pathname === '/' && !reduceMotion) {
                  void fadeToWorks(contentsWrapper).catch((error) => {
                    if (!(error instanceof DOMException && error.name === 'AbortError')) {
                      console.error(error)
                    }
                  })
                } else {
                  contentsWrapper.scrollIntoView({ behavior: 'instant' })
                }
              }
            }}
            data-testid={`nav-link-${route.pathname}`}
          >
            <span className={spanVariants({ isCurrent: isLinkToCurrentPath })}>{route.name}</span>
          </a>
        )
      })}
    </>
  )
}
