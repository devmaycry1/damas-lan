export const BOARD_SIZE = 8;

export function isDarkSquare(row, col) {
    return (row + col) % 2 === 1;
}