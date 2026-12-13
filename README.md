# Suikasha 3D 素材集

漫画のネーム用の 3D デッサン人形「ポーズ人形」（Suikasha Studio）の素材です。
ポーズ・組みポーズ・手の形・キャラ・背景のパーツ・背景のセット・シーンの見本を、JSON とサムネイルで置いています。

- サイト（サムネイルの一覧・選んでダウンロード）: https://k-hana.github.io/suikasha-3d-assets/
- ライセンス: [CC BY 4.0](LICENSE)（表示: Suikasha）。漫画の制作にも、AI の材料にも使えます。

## 使い方

1. サイトでサムネイルを押して選び、「ダウンロード」で 1 つの JSON にまとめて保存します。
2. Studio のポーズ人形の「素材を読み込む」で入れます。入ったものは「自分の」の欄に並びます。
3. Studio の「素材集サイトで探す」から開いたときは、サイトの「Studio で使う」で直接入ります。

Studio の AI のポーズ作り（レシピ）も、このサイトの素材を名前で使います。

## ファイル

| ファイル | 中身 |
|---|---|
| `index.json` | 全部の素材の一覧（種類・id・名前・分類・サムネイルの場所）。サイトはこれを読む |
| `data/poses.json` | 1 人のポーズ（`format: pose-doll-poses`） |
| `data/groups.json` | 2 人以上の組みポーズ |
| `data/hands.json` | 手の形 |
| `data/characters.json` | キャラ（体型・服） |
| `data/parts/*.json` | 背景のパーツ（時代・場所ごと。`family` と `variant` で形の種類） |
| `data/sets.json` | 背景のセット（パーツの並べ方） |
| `data/scenekits.json` | シーンの見本（背景と人物の組み合わせ） |
| `thumbs/<種類>/<id>.webp` | サムネイル（256px） |

ダウンロードした JSON は `{"format":"pose-doll-pack","version":1,"libraries":{…}}` の形で、種類ごとの一覧が入ります。

## 素材を足す（持ち主の作業）

素材は Suikasha の web レポジトリの道具で足します（このレポジトリを web の隣に置く）。

```
make pose-doll-template FILE=new-poses.json   # data/ に足す
make pose-doll-thumbs                         # 変わった素材だけサムネイルを描き、index.json を作り直す
make pose-doll-main                           # Studio に入れる主要な分を選び直す
```

そのあとこのレポジトリでコミットして push すると、GitHub Pages のサイトが更新されます。
