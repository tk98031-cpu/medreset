# MedReset

医師・看護師・医療従事者向けの自律神経管理MVPです。朝・昼・夜の短い入力を `localStorage` に保存し、0〜100点の自律神経スコア、記録一覧、スコア推移を確認できます。

## 起動方法

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

スマホで確認する場合は、同じネットワーク内の端末から開発サーバーの `Network` URL を開きます。例: `http://192.168.x.x:3000`

iPhone / Android ではブラウザの共有メニューからホーム画面に追加すると、PWAとして単独アプリ風に起動できます。

## 公開URL

GitHub Pagesで公開する場合は、`main` ブランチの `docs/` から以下のURLで利用できます。

```text
https://tk98031-cpu.github.io/medreset/
```

## 検証

```bash
npm run typecheck
npm run build
```

## 実装内容

- Next.js App Router
- TypeScript
- Tailwind CSS
- `localStorage` 保存
- 朝チェック、昼リセット、夜リセット
- 記録一覧
- SVGによるスコア推移グラフ
- ダミーデータ自動投入
- 当直翌日の回復モード
- 手術日、救急当番、会議負荷のスコア反映
- PWA manifest
- スマホのセーフエリア、タップ領域、入力ズーム抑制
