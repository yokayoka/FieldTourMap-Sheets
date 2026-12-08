/**
 * データの読み込み元（Requirement 16.1, 16.5, 16.8〜16.10）。
 */
export interface ProjectSource {
  /** 読み込むスプレッドシートID。undefinedなら予備の静的JSONを読む。 */
  spreadsheetId?: string;
  /**
   * `project`パラメータで既定と異なるIDが明示指定された場合のみ、そのID。
   * ブラウザ内永続化キーのサフィックス（16.9）と共有URL（16.8）に用いる。
   */
  explicitProjectId?: string;
}

function normalizeId(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * URLの`project`パラメータと既定のスプレッドシートIDから読み込み元を決定する。
 * 既定IDの表示は`project`なしと同じ扱いにし、共有URLを短く保ち、
 * 永続化データも`project`なしと共通にする。
 */
export function resolveProjectSource(
  search: string,
  defaultProjectId: string | undefined,
): ProjectSource {
  const defaultId = normalizeId(defaultProjectId);
  const requestedId = normalizeId(new URLSearchParams(search).get("project"));

  if (requestedId && requestedId !== defaultId) {
    return { spreadsheetId: requestedId, explicitProjectId: requestedId };
  }
  return { spreadsheetId: defaultId, explicitProjectId: undefined };
}
