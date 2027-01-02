# Architecture

ディレクトリ構造と Atomic Design の境界線を定義する。設計思想の詳細は [[conventions]] を参照。

## Directory Structure

プロジェクトルートの主要ディレクトリと役割。

```
components/          # UI コンポーネント（Atomic Design）
├── Atoms/           # 最小UIパーツ（HTMLタグの置き換えレベル）
├── Molecules/       # 複数Atomsの組み合わせ＋簡単なロジック
├── Organisms/       # ページスケールのUI＋複雑なロジック
└── Layout/          # ページ全体レイアウトテンプレート

libs/                # メソッド・型・i18nなど
src/pages/           # Astro の静的ルート
src/layouts/         # HTML・メタデータ・フォント・ページ遷移
libs/content.ts      # ビルド用データ取得
libs/site.ts         # サイト情報
public/              # 静的アセット
styles/              # グローバルCSS
tests/               # テスト補助ファイル
```

## Atomic Design Boundaries

コンポーネントをどの層に置くかの判断基準。

- **Atoms**: `tw()` + `cva()` で定義されるスタイル付きコンポーネント。外部UIライブラリの re-export も含む
- **Molecules**: Atoms の組み合わせ。フォームやリストアイテムなど、簡単なビジネスロジックを持つ
- **Organisms**: Molecules を複数組み合わせた自己完結したユニット。データ取得・フックも持つ
- **Layout**: `children` を受け取る共通ページテンプレート

## Data Flow

[[libs/content.ts]] が Notion / Tumblr をビルド時に取得し、[[src/pages/[...path].astro]] の
getStaticPaths で既存URLと投稿詳細を生成する。追加投稿はコード変更なしで再ビルド時に反映する。
認証情報を読む [[libs/notion.ts]] / [[libs/tumblr.ts]] は React から import しない。
表示用のプロパティ取得は純粋関数 [[libs/notionProperties.ts]] へ分離する。

作品は [[libs/works.ts]] で Tumblr と MDX のデータを共通化する。
新しい作品は `src/content/works/<slug>.mdx` に置く。英小文字で始まる英小文字・数字・ハイフンの ID を使い、数字のみの Tumblr URL を維持する。
[[src/content.config.ts]] のスキーマで画像と配置を検証する。
MDX 本文は一覧と詳細の両方でキャプションとして表示し、ページ遷移でも更新されるよう React の props に含める。

[[components/Portfolio.tsx]] は共有 Jotai Provider を持つ React island。
Astro ClientRouter が island を永続化し、遷移先の props を更新する。
画像モーダル・React の遷移アニメーション・ナビゲーションを同じ状態で扱う。
拡大する画像には選択元のパスも保存し、履歴を進めた際はそのページが描画されてからモーダルを開く。
リンクは標準の a 要素。[[libs/optimizePostImages.ts]] が画像の表示サイズを決め、
Astro の getImage でビルド時にWebPを生成し、ReactにはURLだけ渡す。
Tumblr と R2（`https://assets.mieze018.net/works/`）の一覧・詳細は生成した srcset を使い、拡大時は指定された元画像を開く。R2 には公開用の画像を置く。
移行する作品には MDX の `tumblrId` に元投稿の数値 ID を文字列で指定する。同じ ID の Tumblr 投稿があれば、元の URL と投稿日時を引き継いで MDX の内容を表示する。
GIF・SVG・fixture画像は変換せず、未変換画像は従来の alt_sizes を使う。
コンテンツの DOM 参照は [[libs/hooks/useContentsWrapperRef.ts]] の callback ref で更新する。
通常のリンク遷移では、Astro の DOM 交換中も退出元のスクロール位置を保つ。
交換中はブラウザのスクロールアンカー補正を止め、ヘッダーが縮んだ際に位置が再補正されるのを防ぐ。
本文は Motion で順にフェードアウト・インする。フェードインはフェードアウトより長くし、遷移先の DOM が接続されたらその位置へスクロールする。
[[libs/hooks/useNavLinkClick.ts#useNavLinkClick]] でトップページの Works を選ぶと、本文をフェードアウトして作品一覧の先頭に移動し、フェードインする。動きを減らす設定では即座に移動する。

fixtures モードだけ [[libs/test/fixtureContent.ts]] を使う。本番でAPIが失敗したときは
ビルドを止め、テストデータを自動で代用しない。セットアップは [[tooling]] を参照。

## Contact

問い合わせは、Turnstileのサイトキーを設定した環境で [[src/worker/contact.ts]] に送信する。Workerは認証を検証し、設定済みの宛先へ通知する。通知本文には必須の名前、Reply-To と同じメールアドレス、問い合わせ内容を順に記載する。サイトキーが空の場合はフォームを表示せず、メールでの問い合わせを案内する。
