function csvCell(value: string | number | null | undefined) {
  const cell = String(value ?? "");
  // Keep signed numeric totals numeric while treating formula-like text as text.
  const safe =
    /^[\s\uFEFF]*[=+@-]/.test(cell) && !/^-?\d+$/.test(cell)
      ? "'" + cell
      : cell;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function csvDocument(rows: (string | number | null | undefined)[][]) {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
