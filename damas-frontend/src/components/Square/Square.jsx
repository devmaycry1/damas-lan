import Piece from '../Piece/Piece';
import {getSquareLabel} from '../../utils/boardUtils.js';
import styles from './Square.module.css';

function Square({
    row,
    col,
    isDark,
    piece,
    isSelected,
    isValidTarget,
    isPlayable,
    isCapturable,
    isLastMove,
    isCapturingOut,
    isPromoted,
    onClick,
}) {
    const squareClass = [
        styles.square,
        isDark ? styles.dark : styles.light,
        isLastMove ? styles.lastMove : '',
        isSelected ? styles.selected : '',
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <button
            type="button"
            className={squareClass}
            onClick={() => onClick(row, col)}
            disabled={!isDark}
            aria-label={`Casa ${getSquareLabel(row, col)}`}
        >
            {piece && (
                <Piece
                    color={piece.color}
                    type={piece.type}
                    isSelected={isSelected}
                    isPlayable={isPlayable}
                    isCapturable={isCapturable}
                    isCapturingOut={isCapturingOut}
                    isPromoted={isPromoted}
                />
            )}
            {!piece && isValidTarget && <span className={styles.hintDot} />}
        </button>
    );
}

export default Square;