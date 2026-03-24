# Substack Reader - 日本語翻訳付きフィードリーダー

Substackの購読フィードを日本語に翻訳して表示するWebアプリケーション。

## アーキテクチャ

```
┌─────────────────────────────────────────────┐
│  Cloudflare Pages (Remix + TypeScript)       │
│                                               │
│  /login   → Cookie 入力フォーム               │
│  /feed    → 購読フィード一覧（日本語翻訳済み）│
│  /post/:subdomain/:slug → 記事詳細           │
└──────────────────┬────────────────────────────┘
                   │ fetch
┌──────────────────▼────────────────────────────┐
│  Cloudflare Worker (Hono + TypeScript)        │
│                                               │
│  POST /api/auth/login    → 認証               │
│  GET  /api/auth/me       → セッション確認     │
│  DELETE /api/auth/logout → ログアウト         │
│  GET  /api/subscriptions → 購読一覧           │
│  GET  /api/feed          → フィード取得       │
│  GET  /api/post/:sub/:slug → 記事本文取得     │
└──────────┬───────────────┬────────────────────┘
           │               │
   ┌───────▼──┐   ┌───────▼──────────┐
   │ Substack  │   │ OpenAI API       │
   │ REST API  │   │ (gpt-4o-mini)    │
   │ (非公式)  │   │ EN → JA 翻訳     │
   └───────────┘   └──────────────────┘
```

## プロジェクト構成

```
my-substack/
├── package.json                          # npm workspaces root
├── worker/                               # Cloudflare Worker (API バックエンド)
│   ├── wrangler.toml
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                      # Hono ルーター
│       ├── substack/
│       │   ├── client.ts                 # Substack API クライアント (fetch ベース)
│       │   └── types.ts                  # 型定義
│       ├── auth/
│       │   └── session.ts                # AES-GCM 暗号化セッション + KV
│       └── translate/
│           └── index.ts                  # OpenAI 翻訳 + KV キャッシュ
└── frontend/                             # Remix on Cloudflare Pages
    ├── wrangler.toml
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── postcss.config.js
    └── app/
        ├── root.tsx
        ├── tailwind.css
        ├── routes/
        │   ├── _index.tsx                # → /feed or /login にリダイレクト
        │   ├── login.tsx                 # Cookie 入力フォーム
        │   ├── feed.tsx                  # 翻訳済みフィード一覧（ページネーション付き）
        │   ├── post.$subdomain.$slug.tsx # 記事詳細（原文/日本語トグル）
        │   └── logout.tsx
        ├── components/
        │   ├── PostCard.tsx              # フィードカード
        │   └── ArticleView.tsx           # 記事ビュー（言語切替付き）
        └── lib/
            └── api.ts                    # Worker API クライアント
```

## 認証方式

Substack の公式認証 API は存在しないため、ブラウザの Cookie を利用します。

1. ブラウザで [substack.com](https://substack.com) にログイン
2. DevTools を開く（F12）
3. **Application** → **Cookies** → `https://substack.com`
4. `substack.sid` と `substack.lli` の値をコピー
5. アプリのログイン画面に貼り付け

セッションは AES-GCM で暗号化され Cloudflare KV に保存されます（有効期限: 7日間）。

## 翻訳

- **OpenAI gpt-4o-mini** を使用（EN → JA）
- フィード一覧: タイトル・サブタイトル・抜粋を翻訳
- 記事詳細: 本文 HTML を段落単位で分割して翻訳（HTML タグは保持）
- 翻訳結果は **KV にキャッシュ**（30日間）して API コスト削減
- フロントエンドで **原文 / 日本語の切り替え** が可能

## セットアップ

### 前提条件

- Node.js >= 18
- npm
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (`npm install -g wrangler`)
- Cloudflare アカウント
- OpenAI API キー

### インストール

```bash
npm install
```

### ローカル開発

```bash
# ターミナル 1: Worker を起動
cd worker
# .dev.vars に以下を記述:
#   OPENAI_API_KEY=sk-...
#   SESSION_SECRET=任意のランダム文字列
wrangler dev

# ターミナル 2: Frontend を起動
cd frontend
npm run dev
```

- Worker: http://localhost:8787
- Frontend: http://localhost:5173

## デプロイ

### 1. Worker

```bash
cd worker

# KV namespace を作成
wrangler kv namespace create SESSIONS
wrangler kv namespace create TRANSLATION_CACHE
```

出力された `id` を `worker/wrangler.toml` に反映:

```toml
[[kv_namespaces]]
binding = "SESSIONS"
id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

[[kv_namespaces]]
binding = "TRANSLATION_CACHE"
id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

シークレットを設定してデプロイ:

```bash
wrangler secret put OPENAI_API_KEY
wrangler secret put SESSION_SECRET
wrangler deploy
```

デプロイ後に表示される Worker の URL（例: `https://substack-reader-api.<account>.workers.dev`）を控えます。

### 2. Frontend

```bash
cd frontend

# Worker の URL を環境変数として .env に設定
echo 'VITE_API_BASE=https://substack-reader-api.<account>.workers.dev' > .env

# ビルド & デプロイ
npm run build
wrangler pages deploy build/client
```

### 3. CORS 設定を更新

Worker の `wrangler.toml` で `FRONTEND_ORIGIN` を Pages の URL に更新:

```toml
[vars]
FRONTEND_ORIGIN = "https://substack-reader-frontend.pages.dev"
```

```bash
cd worker
wrangler deploy
```

## 技術スタック

| 層 | 技術 |
|---|---|
| Backend | Cloudflare Worker + Hono |
| セッション管理 | Cloudflare KV + AES-GCM 暗号化 |
| 翻訳 | OpenAI API (gpt-4o-mini) |
| 翻訳キャッシュ | Cloudflare KV |
| Frontend | Remix v2 + React + Vite |
| スタイリング | Tailwind CSS |
| デプロイ | Cloudflare Pages + Workers |

## 注意事項

- Substack の REST API は**非公式**です。エンドポイントが予告なく変更される可能性があります。
- Cookie の有効期限が切れた場合は再度ログインが必要です。
- OpenAI API の利用料金が発生します。翻訳結果は KV にキャッシュされるため、同じ記事の再翻訳コストは発生しません。
