const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * スプレッドシートの`color`列の値を検証する（Requirement 22.11）。`#rgb`/`#rrggbb`
 * 形式なら前後の空白を除いて返し、それ以外（空欄・色名・不正な値）はundefinedを
 * 返して、呼び出し側で既定色に倒す。
 */
export function normalizeHexColor(value: string | undefined): string | undefined {
  const trimmed = value?.trim() ?? "";
  return HEX_COLOR.test(trimmed) ? trimmed : undefined;
}
