import { useAtom } from 'jotai'
import { useCallback } from 'libs/reactCompat'
import { modalPhotoState } from 'libs/states/atoms'
import type { ModalPhoto } from 'libs/states/types'
import { useHash } from 'libs/useHash'
import { usePathname } from 'libs/usePathname'

/**
 * モーダルの開閉を一元管理する hook
 *
 * Why: 以前は Photo (開く側) と Modal (表示側) に開閉制御が分散していた。
 * この hook で状態の一貫性を保証する。
 *
 * Trade-off: useHash との結合は残るが、URL ハッシュによる
 * ブラウザバック対応という UX 上の利点を優先した。
 */
export const useModalControl = () => {
  const [selection, setSelection] = useAtom(modalPhotoState)
  const pathname = usePathname()
  const [hash, setHash] = useHash()

  const open = useCallback(
    (data: ModalPhoto) => {
      setSelection({ pathname, photo: data })
      setHash('closeup')
    },
    [setSelection, setHash, pathname]
  )

  // 履歴移動では URL が先に変わる。画像を選んだページが描画されてから開く。
  const photo = selection?.pathname === pathname ? selection.photo : null
  const isOpen = hash === 'closeup' && photo !== null

  const close = useCallback(() => {
    // 履歴移動で閉じた後にも Dialog の onClose が届くことがある。
    if (!isOpen) return
    setSelection(null)
    setHash('')
  }, [isOpen, setSelection, setHash])

  return { photo, isOpen, open, close }
}
