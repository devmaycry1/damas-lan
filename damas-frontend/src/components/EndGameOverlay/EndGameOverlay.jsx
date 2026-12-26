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
    const isDraw =
        endReason === 'DRAW_AGREEMENT' ||
        endReason === 'DRAW_REPETITION' ||
        endReason === 'DRAW_20_MOVES' ||
        !winner;

    const isPlayer = Boolean(playerColor);
    const isWinner = !isDraw && isPlayer && playerColor === winner;
    const isLoser = !isDraw && isPlayer && playerColor !== winner;
    const useDiscreetStyle = isLoser || isDraw;

    const winnerLabel = winner === 'WHITE' ? 'claras' : 'escuras';
    const title = isDraw
        ? 'Empate!'
        : isPlayer
            ? isWinner
                ? 'Você venceu!'
                : 'Você perdeu'
            : `Vitória das ${winnerLabel}!`;

    let reasonText;
    if (endReason === 'DRAW_AGREEMENT') {
        reasonText = 'Partida empatada por comum acordo.';
    } else if (endReason === 'DRAW_REPETITION') {
        reasonText = 'Empate por tripla repetição de posição.';
    } else if (endReason === 'DRAW_20_MOVES') {
        reasonText = 'Empate pela regra dos 20 lances de damas sem captura.';
    } else if (endReason === 'FORFEIT') {
        reasonText = isLoser
            ? 'Você encerrou a partida por desistência.'
            : isPlayer
                ? 'O adversário desistiu da partida.'
                : `As ${winner === 'WHITE' ? 'escuras' : 'claras'} desistiram.`;
    } else {
        reasonText = isLoser
            ? 'Você ficou sem jogadas.'
            : isPlayer
                ? 'O adversário ficou sem jogadas.'
                : `As ${winner === 'WHITE' ? 'escuras' : 'claras'} ficaram sem jogadas.`;
    }

    return (
        <div className={styles.backdrop}>
            {!useDiscreetStyle &&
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
                className={`${styles.dialog} ${useDiscreetStyle ? styles.dialogDiscreet : ''}`}
            >
                <div
                    aria-hidden="true"
                    className={`${styles.medallion} ${useDiscreetStyle ? styles.medallionDiscreet : ''}`}
                >
                    {isDraw ? '=' : '♛'}
                </div>

                <div className={`${styles.card} ${useDiscreetStyle ? styles.cardDiscreet : ''}`}>
                    <div className={`${styles.ribbon} ${useDiscreetStyle ? styles.ribbonDiscreet : ''}`}>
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