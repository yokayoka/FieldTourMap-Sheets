/** シート行(string[][])をGoogleの公開CSVエンドポイント相当のCSVテキストへ変換する。 */
export function rowsToCsvText(rows: string[][]): string {
  return rows
    .map((row) =>
      row.map((cell) => (/[,"\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(","),
    )
    .join("\n");
}
