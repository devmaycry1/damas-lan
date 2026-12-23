import Square from '../Square/Square';
import {getBoardIndices, isDarkSquare} from '../../utils/boardUtils.js';
import styles from './Board.module.css';

function hasPosition(positions, row, col) {
    return positions.some((pos) => pos.row === row && pos.col === col);
}

function Board({
    board,
    flipped = false,
    selectedSquare,
    validTargets = [],
    playableSquares = [],
    capturableSquares = [],
    onSquareClick,
}) {
    const {rows, cols, rowLabels, colLabels} = getBoardIndices(flipped);

    return (
        <div className={styles.boardFrame}>
            <div className={styles.rowLabels} aria-hidden="true">
                {rowLabels.map((label) => (
                    <span key={label}>{label}</span>
                ))}
            </div>

            <div className={styles.board} role="grid" aria-label="Tabuleiro de damas">
                {rows.map((row) =>
                    cols.map((col) => {
                        const piece = board[row][col];
                        const isSelected =
                            selectedSquare?.row === row && selectedSquare?.col === col;
                        const isValidTarget = hasPosition(validTargets, row, col);
                        const isPlayable = Boolean(piece) && hasPosition(playableSquares, row, col);
                        const isCapturable = Boolean(piece) && hasPosition(capturableSquares, row, col);

                        return (
                            <Square
                                key={`${row}-${col}`}
                                row={row}
                                col={col}
                                isDark={isDarkSquare(row, col)}
                                piece={piece}
                                isSelected={isSelected}
                                isValidTarget={isValidTarget}
                                isPlayable={isPlayable}
                                isCapturable={isCapturable}
                                onClick={onSquareClick}
                            />
                        );
                    })
                )}
            </div>

            <div className={styles.colLabels} aria-hidden="true">
                {colLabels.map((label) => (
                    <span key={label}>{label}</span>
                ))}
            </div>
        </div>
    );
}

export default Board;