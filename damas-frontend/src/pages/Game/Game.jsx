import {useEffect, useMemo, useRef, useState} from 'react';
import {
    Alert,
    Button,
    Chip,
    CircularProgress,
    Paper,
    Typography,
} from '@mui/material';
import {useNavigate, useParams} from 'react-router-dom';
import Board from '../../components/Board/Board';
import { fetchRoom, leaveRoom } from '../../services/api';
import {createRoomSocket, sendRoomMove} from '../../services/socket';
import styles from './Game.module.css';


function Game() {
    const {roomCode} = useParams();
    const navigate = useNavigate();
    const socketRef = useRef(null);

    const normalizedCode = (roomCode || '').trim().toUpperCase();
    const session = useMemo(() => {
        try {
            const raw = sessionStorage.getItem(`damas_session_${normalizedCode}`);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }, [normalizedCode]);

    const [room, setRoom] = useState(null);
    const [selectedSquare, setSelectedSquare] = useState(null);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState({
        severity: 'info',
        text: 'Conectando à sala...',
    });

    async function handleLeave() {
        if (session?.playerToken && game?.status === 'IN_PROGRESS') {
            try {
                await leaveRoom(normalizedCode, session.playerToken);
            } catch {
                // mesmo se falhar a chamada, permite sair da tela
            }
        }
        sessionStorage.removeItem(`damas_session_${normalizedCode}`);
        navigate('/');
    }

    function getStatusFeedback(roomData) {
        const game = roomData.game;
        if (game.status === 'WAITING') {
            return {
                severity: 'info',
                text: `Aguardando o segundo jogador entrar com o código ${roomData.roomCode}.`,
            };
        }
        if (game.status === 'FINISHED') {
            return {
                severity: 'success',
                text: `Fim de jogo! Vitória das peças ${game.winner === 'WHITE' ? 'claras' : 'escuras'}.`,
            };
        }
        const isMyTurn = session?.playerColor === game.currentTurn;
        return {
            severity: 'info',
            text: isMyTurn
                ? 'É a sua vez! Selecione uma peça para jogar.'
                : `Aguardando a jogada das peças ${game.currentTurn === 'WHITE' ? 'claras' : 'escuras'}.`,
        };
    }

    useEffect(() => {
        let active = true;

        async function init() {
            setLoading(true);
            try {
                const data = await fetchRoom(normalizedCode);
                if (!active) return;
                setRoom(data);
                setFeedback(getStatusFeedback(data));
            } catch (err) {
                if (!active) return;
                setFeedback({severity: 'error', text: err.message});
            } finally {
                if (active) setLoading(false);
            }
        }

        init();

        const client = createRoomSocket({
            roomCode: normalizedCode,
            onConnect: () => setConnected(true),
            onDisconnect: () => setConnected(false),
            onRoomUpdate: (updatedRoom) => {
                setRoom(updatedRoom);
                setSelectedSquare(null);
                setFeedback(getStatusFeedback(updatedRoom));
            },
            onError: (errorMsg) => {
                setFeedback({severity: 'warning', text: errorMsg});
            },
        });

        socketRef.current = client;

        return () => {
            active = false;
            client.deactivate();
        };
    }, [normalizedCode]);

    const game = room?.game;
    const isMyTurn =
        game?.status === 'IN_PROGRESS' &&
        session?.playerColor &&
        session.playerColor === game.currentTurn;

    const validTargets = useMemo(() => {
        if (!game || !selectedSquare || !isMyTurn) return [];
        return game.legalMoves
            .filter(
                (move) =>
                    move.from.row === selectedSquare.row &&
                    move.from.col === selectedSquare.col
            )
            .map((move) => move.to);
    }, [game, selectedSquare, isMyTurn]);

    function handleSquareClick(row, col) {
        if (!game || game.status !== 'IN_PROGRESS') return;

        if (!session?.playerToken) {
            setFeedback({
                severity: 'warning',
                text: 'Você está apenas observando esta sala.',
            });
            return;
        }

        if (!isMyTurn) {
            setFeedback({
                severity: 'warning',
                text: 'Aguarde a sua vez de jogar.',
            });
            return;
        }

        const clickedPiece = game.board[row][col];

        if (selectedSquare && !clickedPiece) {
            try {
                sendRoomMove(
                    socketRef.current,
                    normalizedCode,
                    session.playerToken,
                    selectedSquare,
                    {row, col}
                );
            } catch (err) {
                setFeedback({severity: 'error', text: err.message});
            }
            return;
        }

        if (clickedPiece && clickedPiece.color === session.playerColor) {
            if (selectedSquare?.row === row && selectedSquare?.col === col) {
                setSelectedSquare(null);
            } else {
                setSelectedSquare({row, col});
            }
        }
    }

    async function handleCopyCode() {
        try {
            await navigator.clipboard.writeText(normalizedCode);
            setFeedback({
                severity: 'success',
                text: `Código ${normalizedCode} copiado!`,
            });
        } catch {
            setFeedback({
                severity: 'info',
                text: `Código da sala: ${normalizedCode}`,
            });
        }
    }

    return (
        <main className={styles.container}>
            <div className={styles.header}>
                <Button variant="text" onClick={handleLeave}>
                    ← Sair
                </Button>
                <Typography variant="h6" fontWeight={700}>
                    Sala {normalizedCode}
                </Typography>
                <Button variant="outlined" size="small" onClick={handleCopyCode}>
                    Copiar Código
                </Button>
            </div>

            {loading && <CircularProgress sx={{mt: 4}}/>}

            {!loading && room && game && (
                <>
                    <Paper elevation={1} className={styles.statusBar}>
                        <div className={styles.statusRow}>
                            <Typography variant="body2">
                                <strong>Claras:</strong> {room.whiteNickname} &nbsp;|&nbsp;{' '}
                                <strong>Escuras:</strong> {room.blackNickname || 'Aguardando...'}
                            </Typography>
                            <Chip
                                label={connected ? 'Online' : 'Reconectando...'}
                                color={connected ? 'success' : 'warning'}
                                size="small"
                                variant="outlined"
                            />
                        </div>

                        <div className={styles.statusRow}>
                            <Typography variant="body2">
                                Você:{' '}
                                <strong>
                                    {session?.playerColor === 'WHITE'
                                        ? 'Peças Claras'
                                        : session?.playerColor === 'BLACK'
                                            ? 'Peças Escuras'
                                            : 'Observador'}
                                </strong>
                            </Typography>
                            <Chip
                                label={
                                    game.status === 'WAITING'
                                        ? 'Aguardando Jogador'
                                        : game.status === 'FINISHED'
                                            ? `Vencedor: ${game.winner === 'WHITE' ? 'Claras' : 'Escuras'}`
                                            : game.currentTurn === 'WHITE'
                                                ? 'Vez: Claras'
                                                : 'Vez: Escuras'
                                }
                                color={
                                    game.status === 'FINISHED'
                                        ? 'success'
                                        : game.currentTurn === 'WHITE'
                                            ? 'default'
                                            : 'primary'
                                }
                                size="small"
                            />
                        </div>
                    </Paper>

                    <Board
                        board={game.board}
                        selectedSquare={selectedSquare}
                        validTargets={validTargets}
                        onSquareClick={handleSquareClick}
                    />
                </>
            )}

            <Alert severity={feedback.severity} className={styles.feedback}>
                {feedback.text}
            </Alert>
        </main>
    );
}

export default Game;