import {Button} from '@mui/material';
import styles from './EndGameOverlay.module.css';

const CONFETTI_ITEMS = Array.from({length: 18}, (_, index) => {
    const colors = ['#FFC94D', '#FF7A5C', '#F6EDD9'];
    return {
        left: `${(index * 53) % 97}%`,
        top: `${8 + ((index * 17) % 30)}%`,
        rotate: `${index * 41}deg`,
        delay: `${(index * 0.03).toFixed(2)}s`,
        color: colors[index % 3],
    };
});

function EndGameOverlay({
    winner,
    endReason,
    playerColor,
    moveCount,
    capturesCount,
    queensCount,
    onBackHome,
}) {
    const isPlayer = Boolean(playerColor);
    const isWinner = isPlayer && playerColor === winner;
    const isLoser = isPlayer && playerColor !== winner;

    const winnerLabel = winner === 'WHITE' ? 'claras' : 'escuras';
    const title = isPlayer
        ? isWinner
            ? 'Você venceu!'
            : 'Você perdeu'
        : `Vitória das ${winnerLabel}!`;

    const reasonText =
        endReason === 'FORFEIT'
            ? isLoser
                ? 'Você encerrou a partida por desistência.'
                : isPlayer
                    ? 'O adversário desistiu da partida.'
                    : `As ${winner === 'WHITE' ? 'escuras' : 'claras'} desistiram.`
            : isLoser
                ? 'Você ficou sem jogadas.'
                : isPlayer
                    ? 'O adversário ficou sem jogadas.'
                    : `As ${winner === 'WHITE' ? 'escuras' : 'claras'} ficaram sem jogadas.`;

    return (
        <div className={styles.backdrop}>
            {!isLoser &&
                CONFETTI_ITEMS.map((item, idx) => (
                    <span
                        key={idx}
                        aria-hidden="true"
                        className={styles.confetti}
                        style={{
                            left: item.left,
                            top: item.top,
                            backgroundColor: item.color,
                            transform: `rotate(${item.rotate})`,
                            animationDelay: item.delay,
                        }}
                    />
                ))}

            <div
                role="dialog"
                aria-label="Resultado da partida"
                className={`${styles.dialog} ${isLoser ? styles.dialogDiscreet : ''}`}
            >
                <div
                    aria-hidden="true"
                    className={`${styles.medallion} ${isLoser ? styles.medallionDiscreet : ''}`}
                >
                    ♛
                </div>

                <div className={`${styles.card} ${isLoser ? styles.cardDiscreet : ''}`}>
                    <div className={`${styles.ribbon} ${isLoser ? styles.ribbonDiscreet : ''}`}>
                        <h2 className={styles.title}>{title}</h2>
                    </div>

                    <p className={styles.reason}>{reasonText}</p>

                    <div className={styles.statsGrid}>
                        <div className={styles.statBox}>
                            <b className={styles.statValue}>{moveCount}</b>
                            <span className={styles.statLabel}>
                                {moveCount === 1 ? 'jogada' : 'jogadas'}
                            </span>
                        </div>
                        <div className={styles.statBox}>
                            <b className={styles.statValue}>{capturesCount}</b>
                            <span className={styles.statLabel}>
                                {capturesCount === 1 ? 'captura' : 'capturas'}
                            </span>
                        </div>
                        <div className={styles.statBox}>
                            <b className={styles.statValue}>{queensCount}</b>
                            <span className={styles.statLabel}>
                                {queensCount === 1 ? 'dama' : 'damas'}
                            </span>
                        </div>
                    </div>

                    <Button
                        variant="outlined"
                        onClick={onBackHome}
                        className={styles.backBtn}
                    >
                        Voltar ao início
                    </Button>
                </div>
            </div>
        </div>
    );
}

export default EndGameOverlay;
