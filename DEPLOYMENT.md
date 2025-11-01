# Vercel + Supabase デプロイ手順

このドキュメントでは、コンディショニング管理アプリをVercelとSupabaseを使ってデプロイする完全な手順を説明します。

## 📋 目次
1. [Supabaseのセットアップ](#1-supabaseのセットアップ)
2. [データベースの作成](#2-データベースの作成)
3. [Supabase接続情報の設定](#3-supabase接続情報の設定)
4. [Vercelへのデプロイ](#4-vercelへのデプロイ)
5. [動作確認](#5-動作確認)
6. [トラブルシューティング](#6-トラブルシューティング)

---

## 1. Supabaseのセットアップ

### 1.1 Supabaseアカウント作成

1. [Supabase公式サイト](https://supabase.com/)にアクセス
2. 「Start your project」をクリック
3. GitHubアカウントでサインアップ（または他の方法）

### 1.2 新しいプロジェクトの作成

1. ダッシュボードで「New Project」をクリック
2. 以下の情報を入力：
   - **Name**: `conditioning-app`（任意）
   - **Database Password**: 安全なパスワードを設定（記録しておく）
   - **Region**: `Northeast Asia (Tokyo)` を選択（日本から近い）
   - **Pricing Plan**: Free（無料プラン）
3. 「Create new project」をクリック
4. プロジェクトの作成完了を待つ（約2分）

---

## 2. データベースの作成

### 2.1 SQL Editorを開く

1. 左サイドバーから「SQL Editor」をクリック
2. 「New query」をクリック

### 2.2 スキーマを実行

1. プロジェクトの`supabase-schema.sql`ファイルの内容をコピー
2. SQL Editorにペースト
3. 右下の「Run」ボタンをクリック
4. 成功メッセージが表示されることを確認

### 2.3 データの確認

1. 左サイドバーから「Table Editor」をクリック
2. 以下のテーブルが作成されていることを確認：
   - `players` - 5件のサンプルデータ
   - `condition_records` - 0件（これから入力）
   - `team_settings` - 1件（チーム目標体重）

---

## 3. Supabase接続情報の設定

### 3.1 API キーの取得

1. Supabaseダッシュボードで左サイドバーから「Settings」をクリック
2. 「API」をクリック
3. 以下の情報をコピー（後で使用）：
   - **Project URL**: `https://xxxxxxxxxxxxx.supabase.co`
   - **anon public**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### 3.2 設定ファイルの編集

1. プロジェクトの`js/supabase-config.js`を開く
2. 以下の行を編集：

```javascript
// 変更前
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

// 変更後（コピーした値を貼り付け）
const SUPABASE_URL = 'https://xxxxxxxxxxxxx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
```

3. ファイルを保存

⚠️ **重要**: この設定ファイルは公開されるため、Row Level Security（RLS）が有効になっています。本番環境では適切な認証を追加することを強く推奨します。

---

## 4. Vercelへのデプロイ

### 4.1 Vercelアカウント作成

1. [Vercel公式サイト](https://vercel.com/)にアクセス
2. 「Sign Up」をクリック
3. GitHubアカウントでサインアップ

### 4.2 GitHubリポジトリの準備

#### オプションA: GitHub Desktop使用（推奨・簡単）

1. [GitHub Desktop](https://desktop.github.com/)をダウンロード＆インストール
2. GitHub Desktopを開き、GitHubアカウントでログイン
3. 「File」→「New Repository」をクリック
4. 以下を入力：
   - **Name**: `conditioning-app`
   - **Local Path**: プロジェクトフォルダを選択
5. 「Create Repository」をクリック
6. 「Publish repository」をクリック
   - 「Keep this code private」のチェックを外す（公開リポジトリ）
   - または、チェックを入れたまま（プライベートリポジトリ）
7. 「Publish Repository」をクリック

#### オプションB: Git コマンドライン使用

```bash
# プロジェクトディレクトリに移動
cd /path/to/conditioning-app

# Gitリポジトリを初期化
git init

# すべてのファイルを追加
git add .

# 最初のコミット
git commit -m "Initial commit"

# GitHubに新しいリポジトリを作成（ブラウザで）
# https://github.com/new

# リモートリポジトリを追加
git remote add origin https://github.com/YOUR_USERNAME/conditioning-app.git

# プッシュ
git branch -M main
git push -u origin main
```

### 4.3 Vercelでインポート

1. Vercelダッシュボードで「Add New...」→「Project」をクリック
2. 「Import Git Repository」で作成したリポジトリを選択
3. 「Import」をクリック
4. プロジェクト設定：
   - **Framework Preset**: Other（または自動検出）
   - **Root Directory**: `./`（デフォルト）
   - **Build Command**: 空欄（静的サイトなので不要）
   - **Output Directory**: `./`（デフォルト）
5. 「Deploy」をクリック
6. デプロイ完了を待つ（約1-2分）
7. デプロイ完了後、URLが表示される（例：`https://conditioning-app-xxxxx.vercel.app`）

---

## 5. 動作確認

### 5.1 アプリにアクセス

1. Vercelから提供されたURLにアクセス
2. トップページが表示されることを確認

### 5.2 選手として動作確認

1. 「選手用」カードから選手を選択（例：山田太郎）
2. 「選手としてログイン」をクリック
3. 「データ入力」タブで今日のコンディションを入力：
   - 体重: 75.5
   - RPE: 5
   - 睡眠時間: 7.5
   - 体調: 普通（3）
4. 「記録を保存」をクリック
5. 成功メッセージが表示されることを確認
6. 「記録閲覧」タブに切り替え
7. グラフが表示されることを確認

### 5.3 管理者として動作確認

1. トップページに戻る
2. 「管理者用」カードをクリック
3. 「管理者としてログイン」をクリック
4. ダッシュボードが表示されることを確認
5. 「本日のチーム状況」に先ほど入力したデータが表示されることを確認
6. 「目標設定」タブで目標体重を変更してみる
7. 保存が成功することを確認

### 5.4 Supabaseでデータ確認

1. Supabaseダッシュボードに戻る
2. 「Table Editor」→「condition_records」を開く
3. 入力したデータが保存されていることを確認

---

## 6. トラブルシューティング

### エラー: "選手データの読み込みに失敗しました"

**原因**: Supabase接続設定が正しくない

**解決方法**:
1. `js/supabase-config.js`を開く
2. `SUPABASE_URL`と`SUPABASE_ANON_KEY`が正しいか確認
3. Supabaseダッシュボード→Settings→APIで値を再確認
4. ファイルを保存し、Vercelに再デプロイ

### エラー: "記録の保存に失敗しました"

**原因**: データベーススキーマが正しく作成されていない

**解決方法**:
1. Supabaseダッシュボード→SQL Editorを開く
2. `supabase-schema.sql`の内容を再度実行
3. Table Editorでテーブルが正しく作成されているか確認

### エラー: "Row Level Security policy violation"

**原因**: RLSポリシーが正しく設定されていない

**解決方法**:
1. Supabaseダッシュボード→Authentication→Policiesを開く
2. 各テーブルのポリシーが有効になっているか確認
3. SQLエディタで以下を実行：

```sql
-- 全ユーザーにアクセス許可（開発用）
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for all users" ON players;
CREATE POLICY "Enable read access for all users" ON players FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON players FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON players FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON players FOR DELETE USING (true);

-- condition_recordsとteam_settingsにも同様に適用
```

### Vercelデプロイエラー

**解決方法**:
1. Vercelダッシュボードでデプロイログを確認
2. エラーメッセージを確認
3. 必要に応じてファイルを修正
4. GitHubにプッシュすると自動的に再デプロイされる

### ブラウザコンソールエラー

**確認方法**:
1. ブラウザで`F12`キーを押してデベロッパーツールを開く
2. 「Console」タブを開く
3. エラーメッセージを確認

---

## 🎉 デプロイ完了！

すべての手順が完了したら、アプリは本番環境で動作しています。

### 📱 次のステップ

1. **URLを共有**: チームメンバーにVercel URLを共有
2. **カスタムドメイン設定**（オプション）:
   - Vercelダッシュボード→Settings→Domainsで独自ドメインを設定可能
3. **認証機能の追加**（推奨）:
   - 本番環境では、Supabase Authenticationを使った認証機能の追加を推奨
4. **バックアップ設定**:
   - Supabaseのデータは自動でバックアップされますが、定期的なエクスポートも推奨

### 🔐 セキュリティ注意事項

現在の設定では、**誰でもアクセス可能**な状態です。機密情報を扱う場合は、以下の対策を実施してください：

1. **Supabase Authentication**: ユーザー認証を追加
2. **RLSポリシーの厳格化**: ユーザーごとにデータアクセスを制限
3. **環境変数の使用**: Vercel環境変数でAPIキーを管理

---

## 📚 参考リンク

- [Supabase公式ドキュメント](https://supabase.com/docs)
- [Vercel公式ドキュメント](https://vercel.com/docs)
- [Supabase Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Vercel環境変数](https://vercel.com/docs/concepts/projects/environment-variables)

---

質問や問題がある場合は、プロジェクトのIssuesまたはDiscussionsで質問してください！
