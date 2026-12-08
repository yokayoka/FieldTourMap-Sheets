/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * 既定のスプレッドシートID（Requirement 16.10）。空・未設定なら、
   * `?project=`がない場合は予備の静的JSON設定ファイルを読み込む。
   */
  readonly VITE_DEFAULT_PROJECT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
