import type { VariantProps } from 'class-variance-authority'
import { cva as _cva } from 'class-variance-authority'
import type { JSX, ReactNode } from 'react'

// HTMLタグ用のprops型
type IntrinsicTag = keyof HTMLElementTagNameMap & keyof JSX.IntrinsicElements
type LooseIntrinsicProps = {
  children?: unknown
  className?: string
  [key: string]: unknown
}
// Why: props を never にすることで、個々の props 型を持つコンポーネントを受け入れる。
// PropsOf が実際の型を抽出するため、呼び出し側の props 検査は維持される。
type ComponentLike = ((props: never) => ReactNode) | (new (...args: never[]) => { props: never })
type PropsOf<T> = T extends IntrinsicTag
  ? LooseIntrinsicProps
  : T extends (props: infer P) => unknown
    ? P
    : T extends new (
          ...args: unknown[]
        ) => { props: infer P }
      ? P
      : never

type TwHtmlProps<T extends IntrinsicTag, V extends ReturnType<typeof _cva>> = PropsOf<T> &
  VariantProps<V>

/** HTMLタグ用のprops型 */
export const tw = <T extends IntrinsicTag, V extends ReturnType<typeof _cva>>(
  tag: T,
  variants: V
) => {
  // biome-ignore lint/correctness/noComponentHookFactories: tw は tag と variants を受け取ってコンポーネントを生成するファクトリ関数
  const ComponentWithVariants = (allProps: TwHtmlProps<T, V>) => {
    // Why: className を先に分離しないと ...props でバリアントのクラス名が上書きされてしまう。
    // twe と同様に [variantClasses, className] でマージする。
    const { className, ...props } = allProps
    const Component = tag as IntrinsicTag
    // TypeScript型推論の複雑性を回避するため、明示的に型変換
    const variantConfig = allProps as Parameters<typeof variants>[0]
    const classNames = variants(variantConfig)
    const mergedClassName = [classNames, className].filter(Boolean).join(' ')
    const componentProps = { className: mergedClassName, ...(props as Record<string, unknown>) }
    return <Component {...componentProps} />
  }

  return ComponentWithVariants
}

// Reactコンポーネント用のprops型
type TweComponentProps<
  T extends IntrinsicTag | ComponentLike,
  V extends ReturnType<typeof _cva>,
> = PropsOf<T> &
  VariantProps<V> & {
    className?: string
  }

/** Reactコンポーネント継承用のラッパー */
export const twe = <T extends IntrinsicTag | ComponentLike, V extends ReturnType<typeof _cva>>(
  component: T,
  variants: V
) => {
  // biome-ignore lint/correctness/noComponentHookFactories: twe は component と variants を受け取ってコンポーネントを生成するファクトリ関数
  const Component = (props: TweComponentProps<T, V>) => {
    const { className, ...restProps } = props
    // biome-ignore lint/suspicious/noExplicitAny: JSX component として扱うための最小限の橋渡し
    const WrappedComponent = component as (props: Record<string, unknown>) => any

    // variantのクラス名を生成
    const variantClasses = variants(props as Parameters<V>[0])

    // 最終的なクラス名を結合
    const finalClassName = [variantClasses, className].filter(Boolean).join(' ')

    const componentProps = {
      className: finalClassName,
      ...(restProps as Record<string, unknown>),
    }

    return <WrappedComponent {...componentProps} />
  }

  const componentName =
    typeof component === 'string'
      ? component
      : (component as { displayName?: string; name?: string }).displayName ||
        (component as { displayName?: string; name?: string }).name ||
        'Component'

  Component.displayName = `twe(${componentName})`

  return Component
}
/** importをまとめるためのそのままexport */
export const cva = _cva
