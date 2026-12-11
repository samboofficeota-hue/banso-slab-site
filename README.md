# 伴走法人エスラボ 公式サイト（banso-slab.jp）

WordPress で作っていたサイトを、Vercel で公開する静的サイト（HTML / CSS / JavaScript だけ）に移したもの。
文章・写真・配色・構成は旧サイトのまま。トップに「問いが生まれつづける」セクションを足した。

## 構成

| 場所 | 中身 |
|---|---|
| `index.html` | トップページ（旧サイトの全セクション＋新しいトップセクション） |
| `news-list/` | お知らせ一覧（旧 `/news-list/`） |
| `site-renewal/` | お知らせ記事「ホームページをリニューアルしました」（旧 `/site-renewal/`） |
| `data/questions.json` | トップに流れる 100 件の問い |
| `assets/js/questions.js` | トップのアニメーション |
| `assets/css/style.css` | 全ページの見た目 |
| `vercel.json` | 旧 URL の転送（`/category/news/` → `/news-list/` など）とキャッシュ設定 |

ビルドは不要。Vercel では「Framework Preset: Other」、Build Command・Output Directory は空のままでよい。

## トップの演出

1. 問いが一行ずつ現れ、だんだん速くなって画面を埋め尽くす（約 5 秒・毎回再生）
2. 問いが薄くなって左右に流れはじめ、中央にロゴとビジョンが出る
3. 「いま、生まれている問い」に 100 件の問いがランダムな順に一つずつカタカタと打たれ、入れ替わっていく。いま打っている問いは、背景の同じ問いも光る

- 画面のクリック・スクロール・キー操作、または右下の SKIP で演出を飛ばせる
- `#news` などページの途中へのリンクから来たときと、OS で「視差効果を減らす」を設定しているときは演出を省く
- 画面から外れているあいだは動きを止める

## 問いの差し替え

`data/questions.json` の `questions` を書き換えて push するだけ。件数は何件でもよい。

```json
{
  "version": "2026-12",
  "questions": ["なぜK-POPはいろんな国で人気なんだろう？", "…"]
}
```

1 件はスマホでも収まるよう、30 字前後までを目安にする。
**このファイルは公開される**ので、出元（学校名・学年・名前など）が分かることは書かない。

## ドメインを WordPress から切り替える

1. Vercel でこのリポジトリを Import して公開し、`*.vercel.app` で表示を確認する
2. Vercel → Settings → Domains で `banso-slab.jp` と `www.banso-slab.jp` を追加する
3. ドメイン管理会社の DNS を、Vercel に表示される値（A レコード／CNAME）に変える
4. 切り替わったことを確認してから WordPress を止める

メール（info@banso-slab.jp）の MX レコードは変えないこと。
