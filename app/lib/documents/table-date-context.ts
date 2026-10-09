type Cell = { start: number; end: number; text: string };

function cellsInRow(line: string): Cell[] | null {
  const pipes: number[] = [];
  for (let index = 0; index < line.length; index += 1) {
    if (line[index] !== "|") continue;
    let escapes = 0;
    for (let previous = index - 1; line[previous] === "\\"; previous -= 1) {
      escapes += 1;
    }
    if (escapes % 2 === 0) pipes.push(index);
  }
  if (!pipes.length) return null;
  const boundaries = [-1, ...pipes, line.length];
  const cells = boundaries.slice(0, -1).map((boundary, index) => {
    const start = boundary + 1;
    const end = boundaries[index + 1] ?? line.length;
    return { start, end, text: line.slice(start, end).trim() };
  });
  if (!line.slice(0, pipes[0]).trim()) cells.shift();
  if (!line.slice((pipes.at(-1) ?? -1) + 1).trim()) cells.pop();
  return cells.length > 1 ? cells : null;
}

/** Find the header of this cell in a well-formed contiguous Markdown table. */
export function tableDateFieldAt(
  text: string,
  index: number,
  length: number,
): string | null {
  const rowStart = text.lastIndexOf("\n", index) + 1;
  const nextBreak = text.indexOf("\n", index);
  const rowEnd = nextBreak < 0 ? text.length : nextBreak;
  const cells = cellsInRow(text.slice(rowStart, rowEnd));
  if (!cells) return null;
  const column = cells.findIndex(
    (cell) =>
      index >= rowStart + cell.start && index + length <= rowStart + cell.end,
  );
  if (column < 0) return null;

  let lineEnd = rowStart - 1;
  while (lineEnd >= 0) {
    const lineStart = text.lastIndexOf("\n", lineEnd - 1) + 1;
    const previous = cellsInRow(text.slice(lineStart, lineEnd));
    if (!previous || previous.length !== cells.length) return null;
    if (previous.every((cell) => /^:?-{3,}:?$/u.test(cell.text))) {
      if (lineStart === 0) return null;
      const headerStart = text.lastIndexOf("\n", lineStart - 2) + 1;
      const header = cellsInRow(text.slice(headerStart, lineStart - 1));
      if (!header || header.length !== cells.length) return null;
      return header[column]?.text ?? null;
    }
    lineEnd = lineStart - 1;
  }
  return null;
}
