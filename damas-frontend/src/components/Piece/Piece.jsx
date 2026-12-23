import styles from './Piece.module.css';

function Piece({
    color,
    type,
    isSelected,
    isPlayable,
    isCapturable,
    isCapturingOut,
    isPromoted,
    isLifted,
}) {
    const colorClass = color === 'WHITE' ? styles.white : styles.black;
    const isQueen = type === 'QUEEN';
    const stateClasses = [
        isQueen ? styles.queen : '',
        isPlayable ? styles.playable : '',
        isCapturable ? styles.capturable : '',
        isSelected ? styles.selected : '',
        isCapturingOut ? styles.gone : '',
        isPromoted ? styles.promoted : '',
        isLifted ? styles.lifted : '',
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div
            className={`${styles.piece} ${colorClass} ${stateClasses}`}
            aria-label={`${color === 'WHITE' ? 'Peça clara' : 'Peça escura'}${isQueen ? ' dama' : ''}`}
        >
            {isQueen && <span className={styles.crown}>♛</span>}
        </div>
    );
}

export default Piece;