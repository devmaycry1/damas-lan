import Piece from '../Piece/Piece';
import Square from '../Square/Square';
import {BOARD_SIZE, getBoardIndices, isDarkSquare} from '../../utils/boardUtils.js';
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
    lastMoveSquares = [],
    movingPiece = null,
    capturingSquares = [],
    promotedSquare = null,
    shake = false,
    overlay = null,
    onSquareClick,
}) {
    const {rows, cols, rowLabels, colLabels} = getBoardIndices(flipped);

    const movingDisplayRow = movingPiece
        ? flipped
            ? BOARD_SIZE - 1 - movingPiece.row
            : movingPiece.row
        : 0;
    const movingDisplayCol = movingPiece
        ? flipped
            ? BOARD_SIZE - 1 - movingPiece.col
            : movingPiece.col
        : 0;

    return (
        <div className={`${styles.boardFrame} ${shake ? styles.shake : ''}`}>
            <div className={styles.rowLabels} aria-hidden="true">
                {rowLabels.map((label) => (
                    <span key={label}>{label}</span>
                ))}
            </div>

            <div className={styles.boardStage}>
                <div className={styles.board} role="grid" aria-label="Tabuleiro de damas">
                    {rows.map((row) =>
                        cols.map((col) => {
                            const piece = board[row][col];
                            const isSelected =
                                selectedSquare?.row === row && selectedSquare?.col === col;
                            const isValidTarget = hasPosition(validTargets, row, col);
                            const isPlayable =
                                Boolean(piece) && hasPosition(playableSquares, row, col);
                            const isCapturable =
                                Boolean(piece) && hasPosition(capturableSquares, row, col);
                            const isLastMove = hasPosition(lastMoveSquares, row, col);
                            const isCapturingOut =
                                Boolean(piece) && hasPosition(capturingSquares, row, col);
                            const isPromoted =
                                Boolean(piece) &&
                                promotedSquare?.row === row &&
                                promotedSquare?.col === col;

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
                                    isLastMove={isLastMove}
                                    isCapturingOut={isCapturingOut}
                                    isPromoted={isPromoted}
                                    onClick={onSquareClick}
                                />
                            );
                        })
                    )}
                </div>

                {movingPiece && (
                    <div
                        className={styles.movingLayer}
                        style={{
                            transform: `translate(${movingDisplayCol * 100}%, ${movingDisplayRow * 100}%)`,
                        }}
                        aria-hidden="true"
                    >
                        <Piece
                            color={movingPiece.color}
                            type={movingPiece.type}
                            isLifted
                        />
                    </div>
                )}

                {overlay}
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
