import {useState} from 'react';
import {Alert, Button, TextField} from '@mui/material';
import {useNavigate} from 'react-router-dom';
import {createRoom, joinRoom} from '../../services/api';
import styles from './Home.module.css';

const DESKTOP_PIECES = {
    '0,1': 'black',
    '0,5': 'black',
    '1,2': 'black',
    '1,6': 'black',
    '2,1': 'black',
    '2,7': 'black',
    '3,4': 'black',
    '4,3': 'white',
    '5,0': 'white',
    '5,6': 'white',
    '6,1': 'white',
    '6,5': 'white',
    '7,2': 'white',
    '7,4': 'white',
};

const MOBILE_PIECES = {
    '0,1': 'black',
    '0,5': 'black',
    '1,2': 'black',
    '1,6': 'black',
    '2,3': 'white',
    '3,0': 'white',
    '3,6': 'white',
};

function DecorativeBoard({rows, pieces, className}) {
    return (
        <div
            role="img"
            aria-label="Tabuleiro de damas com uma partida em andamento"
            className={className}
        >
            {Array.from({length: rows}, (_, r) =>
                Array.from({length: 8}, (__, c) => {
                    const isDark = (r + c) % 2 === 1;
                    const piece = pieces[`${r},${c}`];
                    return (
                        <div
                            key={`${r}-${c}`}
                            className={`${styles.decoCell} ${isDark ? styles.decoDark : styles.decoLight}`}
                        >
                            {piece && (
                                <span
                                    className={`${styles.decoPiece} ${
                                        piece === 'white' ? styles.decoWhite : styles.decoBlack
                                    }`}
                                />
                            )}
                        </div>
                    );
                })
            )}
        </div>
    );
}

function Home() {
    const navigate = useNavigate();
    const [nickname, setNickname] = useState('');
    const [roomCode, setRoomCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    function savePlayerSession(roomData) {
        sessionStorage.setItem(
            `damas_session_${roomData.roomCode}`,
            JSON.stringify({
                playerToken: roomData.playerToken,
                playerColor: roomData.playerColor,
                nickname:
                    roomData.playerColor === 'WHITE'
                        ? roomData.whiteNickname
                        : roomData.blackNickname,
            })
        );
    }

    async function handleCreateRoom() {
        setError('');
        setLoading(true);
        try {
            const data = await createRoom(nickname.trim() || undefined);
            savePlayerSession(data);
            navigate(`/room/${data.roomCode}`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleJoinRoom(event) {
        event.preventDefault();
        if (!roomCode.trim()) {
            setError('Digite o código da sala para entrar.');
            return;
        }

        setError('');
        setLoading(true);
        try {
            const data = await joinRoom(roomCode, nickname.trim() || undefined);
            savePlayerSession(data);
            navigate(`/room/${data.roomCode}`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className={styles.page}>
            <section className={styles.hero}>
                <div className={styles.heroLeft}>
                    <header className={styles.heroHeader}>
                        <h1 className={styles.title}>Damas LAN</h1>
                        <p className={styles.subtitleDesktop}>
                            Puxe uma cadeira: damas brasileiras ao vivo com quem está na sua rede.
                        </p>
                        <p className={styles.subtitleMobile}>
                            Damas brasileiras ao vivo com quem está na sua rede.
                        </p>
                    </header>

                    <DecorativeBoard
                        rows={4}
                        pieces={MOBILE_PIECES}
                        className={styles.decoBoardMobile}
                    />

                    <div className={styles.card}>
                        <label htmlFor="nickname-input" className={styles.label}>
                            Seu apelido (opcional)
                        </label>
                        <TextField
                            id="nickname-input"
                            variant="outlined"
                            fullWidth
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            slotProps={{htmlInput: {maxLength: 20}}}
                        />

                        <Button
                            variant="contained"
                            onClick={handleCreateRoom}
                            disabled={loading}
                            className={styles.createBtn}
                        >
                            Criar nova sala
                        </Button>

                        <label htmlFor="room-code-input" className={`${styles.label} ${styles.codeLabel}`}>
                            Recebeu um código?
                        </label>
                        <form className={styles.joinRow} onSubmit={handleJoinRoom}>
                            <TextField
                                id="room-code-input"
                                placeholder="Ex.: J66MAD"
                                variant="outlined"
                                fullWidth
                                value={roomCode}
                                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                                slotProps={{htmlInput: {maxLength: 6}}}
                            />
                            <Button
                                type="submit"
                                variant="outlined"
                                disabled={loading}
                                className={styles.enterBtn}
                            >
                                Entrar
                            </Button>
                        </form>

                        {error && (
                            <Alert severity="error" className={styles.error}>
                                {error}
                            </Alert>
                        )}

                        <ol className={styles.mobileSteps}>
                            <li>
                                <b>1</b>
                                Crie a sala
                            </li>
                            <li>
                                <b>2</b>
                                Envie o código
                            </li>
                            <li>
                                <b>3</b>
                                Joguem
                            </li>
                        </ol>
                    </div>
                </div>

                <DecorativeBoard
                    rows={8}
                    pieces={DESKTOP_PIECES}
                    className={styles.decoBoardDesktop}
                />
            </section>

            <section className={styles.footerStrip} aria-label="Como funciona e regras">
                <ol className={styles.desktopSteps}>
                    <li>
                        <span className={styles.stepBadge} aria-hidden="true">1</span>
                        <div>
                            <b>Crie a sala</b>
                            <p>Escolha um apelido, se quiser.</p>
                        </div>
                    </li>
                    <li>
                        <span className={styles.stepBadge} aria-hidden="true">2</span>
                        <div>
                            <b>Envie o código</b>
                            <p>Seu adversário entra na mesma rede.</p>
                        </div>
                    </li>
                    <li>
                        <span className={styles.stepBadge} aria-hidden="true">3</span>
                        <div>
                            <b>Joguem</b>
                            <p>As claras começam a partida.</p>
                        </div>
                    </li>
                </ol>

                <div className={styles.rulesBox}>
                    <b>Regras brasileiras</b>
                    <p>Captura obrigatória, lei da maioria, peça captura para trás e dama voadora.</p>
                </div>
            </section>
        </main>
    );
}

export default Home;
