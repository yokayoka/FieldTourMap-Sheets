# 主催者向けガイド（Googleスプレッドシートでのデータ作成・公開）

このガイドは、野外実習の主催者・教員が Google スプレッドシートでレイヤー構成やツアー（見学ポイント・ルート・写真動画リンク・参考文献）を作成し、参加者向けアプリで表示するまでの手順を説明する。プログラミングや Git の知識は不要である。

本アプリ（FieldTourMap-Sheets）では、データは原則として Google スプレッドシートで定義する。アプリはスプレッドシートの「ウェブに公開」機能で得られる公開データを、ログインや API キーなしで読み取るだけで動作する。スプレッドシートを編集すれば、アプリの再デプロイなしに、参加者がページを再読み込みした時点で内容が反映される。

## 1. スプレッドシートを作成する

### サンプルデータから始める

`docs/sample-project/` に、実際にアプリが読み込めるシート構成のサンプルを CSV 形式で用意している（`Layers.csv`, `Tours.csv`, `POIs.csv`, `Media.csv`, `ReferencePapers.csv`, `Routes.csv`, `RoutePoints.csv` の 7 ファイル）。

1. 新しい Google スプレッドシートを作成する。
2. 下部のシートタブを 7 つ用意し、それぞれ `Layers`, `Tours`, `POIs`, `Media`, `ReferencePapers`, `Routes`, `RoutePoints` という名前に変更する（大文字・小文字も一致させる）。
3. 各 CSV ファイルの内容をテキストエディタで開いてコピーし、対応するシートの A1 セルに貼り付ける（Google スプレッドシートはカンマ区切りのテキストを自動的にセルへ展開する）。

### 各シートの列構成

1 行目は列名（ヘッダー）とし、2 行目以降に 1 行 1 件でデータを書く。列は列名で対応付けるため、列名の綴りを一致させること。`tourId`/`poiId`/`routeId` は行同士を紐付けるキーで、1 つのスプレッドシートに複数のツアーを同居させられる。

| シート名 | 列 |
| --- | --- |
| `Layers` | id, name, type, urlTemplate, attribution, opacity, minZoom, maxZoom, defaultVisible, color（任意）, maxNativeZoom（任意） |
| `Tours` | tourId, title, description, layerIds（カンマ区切り） |
| `POIs` | tourId, poiId, name, description, lat, lng |
| `Media` | tourId, poiId, url, caption, type（`photo`または`video`） |
| `ReferencePapers` | tourId, poiId, url, citation |
| `Routes` | tourId, routeId, name |
| `RoutePoints` | tourId, routeId, order（0始まりの通し番号）, lat, lng |

### レイヤー（`Layers` シート）

地図タイル（地理院地図・シームレス地質図等）を 1 行 1 レイヤーで定義する。

- **id**: 半角英数字のレイヤー識別子。`Tours` シートの `layerIds` から参照される
- **name**: 画面に表示される名称
- **type**: `base`（背景地図。同時に 1 枚だけ表示）または `overlay`（重ね表示。複数同時 ON 可）
- **urlTemplate**: `{z}/{x}/{y}` プレースホルダを含む XYZ 形式の URL（例: `https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png`）
- **attribution**: 地図の出典表記
- **opacity**: 0〜1（オーバーレイを重ねて見せたい場合は 0.5〜0.6 程度が目安）
- **minZoom / maxZoom**: 地図上でそのレイヤーを表示するズーム範囲
- **maxNativeZoom**（任意）: タイルが実際に存在するズームの上限。`maxZoom` をこれより大きくすると、それより拡大した表示ではこのズームのタイルを拡大して表示する（例: ズーム14〜16のタイルを `maxNativeZoom` 16・`maxZoom` 18 で表示）。空欄なら `maxZoom` までタイルを要求する。画像タイル・GeoJSON タイルのどちらにも使える
- **defaultVisible**: 参加者が最初にアプリを開いたときに表示するか（`true`/`false`。スプレッドシート上で `TRUE`/`FALSE` に変換されてもよい）

`base` のレイヤーが少なくとも 1 つ必要である。タイル URL に `{z}/{x}/{y}` が無い等、形式が不正なレイヤーがあると読み込み時にエラーになる。URL の前後に紛れ込んだ空白・タブは自動的に取り除かれる。

#### GeoJSON タイル（地理院の地形分類など）

`urlTemplate` が `.geojson` で終わるレイヤーは、画像ではなく GeoJSON タイルとして読み込み、アプリ上で塗り分けて表示する。列の追加は不要。

国土地理院の地形分類（自然地形）タイルは、次の 1 行で追加できる。

| id | name | type | urlTemplate | attribution | opacity | minZoom | maxZoom | defaultVisible |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| gsi-landform | 地理院地形分類 | overlay | `https://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification1/{z}/{x}/{y}.geojson` | 地理院タイル（国土地理院） | 0.6 | 15 | 16 | FALSE |

- 国土地理院の[凡例対応表](https://www.gsi.go.jp/bousaichiri/bousaichiri41017.html)の 22 分類の配色で塗り分けられ、地図をタップするとその地点の分類名（例:「扇状地」）が表示される。
- データがあるのはズーム 14〜16 で、整備されていない地域は何も表示されない。ズーム 14 のタイルは 1 枚 600KB を超えることがあるため、`minZoom` は 15 を推奨する。
- `maxZoom` を 16 より大きくした場合、それより拡大した表示ではズーム 16 のデータが拡大表示される。
- GeoJSON タイルはオフライン用のキャッシュ対象外である（電波のない場所では表示されない）。
- 地理院の地形分類以外の GeoJSON タイルは、`color` 列に書いた色（例: `#e0301e`）で描画される。`color` 列がない・空欄の場合は青で描画される。`color` 列は省略してよい（既存のシートはそのまま使える）。

#### 自前の GIS データを GeoJSON タイルにする

GeoPackage 等の自前データは、データ専用リポジトリ [FieldTourMap-VectorTiles](https://github.com/yokayoka/FieldTourMap-VectorTiles) の変換スクリプトで GeoJSON タイルにし、同リポジトリに置いて GitHub Pages で配信する。手順と収録済みデータの URL は同リポジトリの README を参照。

### ツアー・見学ポイント・ルート

- **`Tours`**: 実習（コース・回次）ごとに 1 行。`layerIds` に、そのツアーで初期表示したいレイヤーの `id` をカンマ区切りで書く。
- **`POIs`**: 見学ポイントを 1 行 1 地点で書く。緯度・経度は Google マップ等で地点を右クリック（長押し）すると表示される値をそのまま使える。
- **`Media`**: 見学ポイントに添付する写真・動画の共有リンク（Google Drive / Dropbox 等）。1 つの地点に複数行書ける。
- **`ReferencePapers`**: 見学ポイントに関連する参考論文等の URL と引用表記。
- **`Routes` / `RoutePoints`**: 巡検ルート。`Routes` にルート名、`RoutePoints` に通過点を `order` 順に書く。

URL は `http://` または `https://` で始まる必要がある。

## 2. スプレッドシートを「ウェブに公開」する

1. Google スプレッドシートを開き、「ファイル」→「共有」→「ウェブに公開」を選択する。
2. 「公開」ボタンを押す（既定の設定のままでよい）。
3. アドレスバーの URL（`https://docs.google.com/spreadsheets/d/<スプレッドシートID>/edit`）から `<スプレッドシートID>` の部分（`/d/` と `/edit` の間の文字列）を控える。

**注意**: 「ウェブに公開」は誰でも閲覧できる状態になる設定である。個人情報や公開したくない情報を含めないこと。

## 3. 参加者に URL を共有する

参加者には `https://yokayoka.github.io/FieldTourMap-Sheets/?project=<スプレッドシートID>` という URL を共有する。

スプレッドシートを編集した内容は、参加者がページを再読み込みすると反映される（Google 側の公開データの更新に数分かかることがある）。

## （リポジトリ管理者向け）既定のスプレッドシートを設定する

アプリには既定のスプレッドシートを 1 つ設定できる。設定すると、`?project=` を付けない URL（`https://yokayoka.github.io/FieldTourMap-Sheets/`）でそのスプレッドシートが表示される。`?project=<別のID>` を付ければ、従来どおり別のスプレッドシートに切り替わる。

1. リポジトリ直下の `.env` を開き、`VITE_DEFAULT_PROJECT_ID=` の後ろにスプレッドシート ID を書く。
   ```
   VITE_DEFAULT_PROJECT_ID=<スプレッドシートID>
   ```
2. 変更をコミットして push する。GitHub Actions のデプロイ完了後に反映される。

この設定の変更だけは再デプロイが必要だが、既定のスプレッドシートの**中身**を編集した場合は再デプロイ不要である。`VITE_DEFAULT_PROJECT_ID` が空の場合、`?project=` なしの URL ではリポジトリ内の予備データ（`public/config/`）が表示される。

既定のスプレッドシートを表示しているときの共有 URL には `project` パラメータが付かない。観察メモ等の端末内の保存データも、`?project=` なしで開いたときと共通になる。

## 動作確認の範囲について

参加者向けアプリのスプレッドシート読み込み（Requirement 16）は、OAuth 等の外部アカウントを必要としないため E2E テストで自動検証されている。一方、スプレッドシートの「ウェブに公開」設定が実際に反映され、参加者側から匿名で読み取れることは、参加者に URL を共有する前に主催者自身が一度確認すること。
