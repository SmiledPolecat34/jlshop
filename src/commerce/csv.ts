/** Export tableur : séparateur « ; » et virgule décimale, comme Excel en français. */
export type CsvCell = string | number;

const cell = (value: CsvCell) => {
  let text =
    typeof value === 'number'
      ? value.toLocaleString('fr-FR', { useGrouping: false, maximumFractionDigits: 2 })
      : value;
  // Un texte saisi par un client ne doit jamais être lu comme une formule.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};

export const toCsv = (rows: CsvCell[][]) => rows.map((row) => row.map(cell).join(';')).join('\r\n');

export function downloadCsv(name: string, rows: CsvCell[][]) {
  const link = document.createElement('a');
  // La marque d'ordre des octets préserve les accents à l'ouverture.
  link.href = URL.createObjectURL(
    new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }),
  );
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
