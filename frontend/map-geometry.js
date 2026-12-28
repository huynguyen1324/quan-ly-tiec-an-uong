export function mapItemSize(type, item) {
  if (type === "table") return item.orientation === "horizontal" ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 };
  if (type === "zone") return {
    cols: Number(item.col_span || item.colSpan || 1),
    rows: Number(item.row_span || item.rowSpan || 1)
  };
  const span = Math.max(1, Number(item.span) || 1);
  return item.orientation === "horizontal" ? { cols: span, rows: 1 } : { cols: 1, rows: span };
}

export function tablesOverlap(tableA, tableB) {
  const sizeA = mapItemSize("table", tableA);
  const sizeB = mapItemSize("table", tableB);
  return tableA.col < tableB.col + sizeB.cols && tableA.col + sizeA.cols > tableB.col &&
    tableA.row < tableB.row + sizeB.rows && tableA.row + sizeA.rows > tableB.row;
}
