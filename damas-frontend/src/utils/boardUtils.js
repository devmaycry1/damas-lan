export const BOARD_SIZE = 8;

export function isDarkSquare(row, col) {
    return (row + col) % 2 === 1;
}

export function getBoardIndices(flipped = false) {
    const base = [0, 1, 2, 3, 4, 5, 6, 7];
    const indices = flipped ? [...base].reverse() : base;
    return {
        rows: indices,
        cols: indices,
        rowLabels: indices.map((r) => String(BOARD_SIZE - r)),
        colLabels: indices.map((c) => String.fromCharCode(65 + c)),
    };
}

export function getSquareLabel(row, col) {
    return `${String.fromCharCode(65 + col)}${BOARD_SIZE - row}`;
}