import styles from './Piece.module.css';

function Piece({color, type, isSelected}) {
    const colorClass = color === 'WHITE' ? styles.white : styles.black;
    const selectedClass = isSelected ? styles.selected : '';

    return (
        <div
            className={`${styles.piece} ${colorClass} ${selectedClass}`}
            aria-label={`${color === 'WHITE' ? 'Peça clara' : 'Peça escura'}${type === 'KING' ? ' dama' : ''}`}
        >
            {type === 'KING' && <span className={styles.crown}>♛</span>}
        </div>
    );
}

export default Piece;