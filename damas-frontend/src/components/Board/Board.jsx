import Square from '../Square/Square';
import {isDarkSquare} from '../../utils/boardUtils.js';
import styles from './Board.module.css';

function Board({board, selectedSquare, validTargets = [], onSquareClick}) {
    return (
        <div className={styles.board} role="grid" aria-label="Tabuleiro de damas">
            {board.map((rowArr, row) =>
                rowArr.map((piece, col) => {
                    const isSelected =
                        selectedSquare?.row === row && selectedSquare?.col === col;
                    const isValidTarget = validTargets.some(
                        (target) => target.row === row && target.col === col
                    );

                    return (
                        <Square
                            key={`${row}-${col}`}
                            row={row}
                            col={col}
                            isDark={isDarkSquare(row, col)}
                            piece={piece}
                            isSelected={isSelected}
                            isValidTarget={isValidTarget}
                            onClick={onSquareClick}
                        />
                    );
                })
            )}
        </div>
    );
}

export default Board;