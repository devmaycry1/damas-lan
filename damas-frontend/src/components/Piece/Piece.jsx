import styles from './Piece.module.css';

function Piece({color, type, isSelected, isPlayable, isCapturable}) {
    const colorClass = color === 'WHITE' ? styles.white : styles.black;
    const stateClasses = [
        isPlayable ? styles.playable : '',
        isCapturable ? styles.capturable : '',
        isSelected ? styles.selected : '',
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div
            className={`${styles.piece} ${colorClass} ${stateClasses}`}
            aria-label={`${color === 'WHITE' ? 'Peça clara' : 'Peça escura'}${type === 'KING' ? ' dama' : ''}`}
        >
            {type === 'KING' && <span className={styles.crown}>♛</span>}
        </div>
    );
}

export default Piece;