import styles from './Piece.module.css';

const PROMO_SPARKS = [
    {dx: '0px', dy: '-28px'},
    {dx: '24px', dy: '-14px'},
    {dx: '24px', dy: '14px'},
    {dx: '0px', dy: '28px'},
    {dx: '-24px', dy: '14px'},
    {dx: '-24px', dy: '-14px'},
];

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
            {isPromoted && (
                <>
                    <span className={styles.promoRing} aria-hidden="true" />
                    {PROMO_SPARKS.map((spark, idx) => (
                        <span
                            key={idx}
                            aria-hidden="true"
                            className={styles.promoSpark}
                            style={{'--dx': spark.dx, '--dy': spark.dy}}
                        />
                    ))}
                </>
            )}
            {isQueen && <span className={styles.crown}>♛</span>}
        </div>
    );
}

export default Piece;