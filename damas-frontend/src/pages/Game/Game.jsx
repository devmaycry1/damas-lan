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


function getStatusFeedback(roomData, session) {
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
    const hasMandatoryCapture =
        isMyTurn && game.legalMoves.some((move) => move.capturedPositions?.length > 0);
    if (hasMandatoryCapture) {
        return {
            severity: 'warning',
            text: 'Sua vez: captura obrigatória! Mova uma peça com anel dourado para o ponto marcado.',
        };
    }
    return {
        severity: 'info',
        text: isMyTurn
            ? 'É a sua vez! Selecione uma peça com anel dourado para jogar.'
            : `Aguardando a jogada das peças ${game.currentTurn === 'WHITE' ? 'claras' : 'escuras'}.`,
    };
}

function snapshotGame(game) {
    return {
        ...game,
        board: game.board.map((row) =>
            row.map((piece) => piece ? {...piece} : null)
        ),
        legalMoves: game.legalMoves.map((move) => ({
            ...move,
            from: {...move.from},
            to: {...move.to},
            path: move.path.map((position) => ({...position})),
            capturedPositions: move.capturedPositions.map((position) => ({...position})),
        })),
    };
}

function createOptimisticGame(game, from, to) {
    const move = game.legalMoves.find(
        (candidate) =>
            candidate.from.row === from.row &&
            candidate.from.col === from.col &&
            candidate.to.row === to.row &&
            candidate.to.col === to.col
    );
    const piece = game.board[from.row][from.col];
    if (!move || !piece) return null;

    const board = game.board.map((row) => row.slice());
    board[from.row][from.col] = null;
    move.capturedPositions.forEach(({row, col}) => {
        board[row][col] = null;
    });

    const promotionRow = piece.color === 'WHITE' ? 0 : board.length - 1;
    board[to.row][to.col] =
        piece.type !== 'KING' && to.row === promotionRow
            ? {...piece, type: 'KING'}
            : piece;

    return {
        ...game,
        board,
        currentTurn: game.currentTurn === 'WHITE' ? 'BLACK' : 'WHITE',
        legalMoves: [],
        moveCount: game.moveCount + 1,
    };
}

function Game() {
    const {roomCode} = useParams();
    const navigate = useNavigate();
    const socketRef = useRef(null);
    const pendingMoveRef = useRef(null);
    const latestServerMoveCountRef = useRef(-1);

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

    useEffect(() => {
        let active = true;
        pendingMoveRef.current = null;
        latestServerMoveCountRef.current = -1;

        async function init() {
            setLoading(true);
            try {
                const data = await fetchRoom(normalizedCode);
                if (!active) return;
                if (data.game.moveCount < latestServerMoveCountRef.current) return;
                latestServerMoveCountRef.current = Math.max(
                    latestServerMoveCountRef.current,
                    data.game.moveCount
                );
                setRoom(data);
                setFeedback(getStatusFeedback(data, session));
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
                if (!active) return;
                const moveCount = updatedRoom.game.moveCount;
                if (moveCount < latestServerMoveCountRef.current) return;

                const pendingMove = pendingMoveRef.current;
                if (pendingMove && moveCount <= pendingMove.previousMoveCount) return;

                latestServerMoveCountRef.current = Math.max(
                    latestServerMoveCountRef.current,
                    moveCount
                );
                pendingMoveRef.current = null;
                setRoom(updatedRoom);
                setSelectedSquare(null);
                setFeedback(getStatusFeedback(updatedRoom, session));
            },
            onMoveRejected: (errorMsg) => {
                if (!active) return;
                const pendingMove = pendingMoveRef.current;
                if (pendingMove) {
                    pendingMoveRef.current = null;
                    setRoom((currentRoom) =>
                        currentRoom
                            ? {...currentRoom, game: pendingMove.previousGame}
                            : currentRoom
                    );
                    setSelectedSquare(null);
                }
                setFeedback({severity: 'warning', text: errorMsg});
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
    }, [normalizedCode, session]);

    const game = room?.game;
    const flipped = session?.playerColor === 'BLACK';
    const isMyTurn =
        game?.status === 'IN_PROGRESS' &&
        session?.playerColor &&
        session.playerColor === game.currentTurn;

    const hasMandatoryCapture = useMemo(
        () =>
            Boolean(
                isMyTurn &&
                    game?.legalMoves?.some((move) => move.capturedPositions?.length > 0)
            ),
        [game, isMyTurn]
    );

    const playableSquares = useMemo(() => {
        if (!game || !isMyTurn) return [];
        const unique = new Map();
        game.legalMoves.forEach((move) => {
            unique.set(`${move.from.row},${move.from.col}`, move.from);
        });
        return Array.from(unique.values());
    }, [game, isMyTurn]);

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

    const capturableSquares = useMemo(() => {
        if (!game || !isMyTurn) return [];
        const relevantMoves = selectedSquare
            ? game.legalMoves.filter(
                  (move) =>
                      move.from.row === selectedSquare.row &&
                      move.from.col === selectedSquare.col
              )
            : hasMandatoryCapture
                ? game.legalMoves
                : [];

        const unique = new Map();
        relevantMoves.forEach((move) => {
            move.capturedPositions?.forEach((pos) => {
                unique.set(`${pos.row},${pos.col}`, pos);
            });
        });
        return Array.from(unique.values());
    }, [game, isMyTurn, selectedSquare, hasMandatoryCapture]);

    function handleSquareClick(row, col) {
        if (pendingMoveRef.current) return;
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

        const isTargetValid = validTargets.some(
            (target) => target.row === row && target.col === col
        );

        if (selectedSquare && isTargetValid) {
            const from = {...selectedSquare};
            const to = {row, col};
            const previousGame = snapshotGame(game);
            const pendingMove = {
                previousGame,
                previousMoveCount: game.moveCount,
            };
            const optimisticGame = createOptimisticGame(game, from, to);
            pendingMoveRef.current = pendingMove;
            setSelectedSquare(null);

            if (optimisticGame) {
                setRoom((currentRoom) =>
                    currentRoom ? {...currentRoom, game: optimisticGame} : currentRoom
                );
                setFeedback(getStatusFeedback({...room, game: optimisticGame}, session));
            }

            try {
                sendRoomMove(
                    socketRef.current,
                    normalizedCode,
                    session.playerToken,
                    from,
                    to
                );
            } catch (err) {
                if (pendingMoveRef.current === pendingMove) {
                    pendingMoveRef.current = null;
                    setRoom((currentRoom) =>
                        currentRoom
                            ? {...currentRoom, game: previousGame}
                            : currentRoom
                    );
                }
                setFeedback({severity: 'error', text: err.message});
            }
            return;
        }

        const clickedPiece = game.board[row][col];
        if (clickedPiece && clickedPiece.color === session.playerColor) {
            const canPlay = playableSquares.some(
                (pos) => pos.row === row && pos.col === col
            );
            if (!canPlay) {
                setSelectedSquare(null);
                if (hasMandatoryCapture) {
                    setFeedback({
                        severity: 'warning',
                        text: 'Captura obrigatória! Escolha uma peça com anel dourado.',
                    });
                }
                return;
            }
            if (selectedSquare?.row === row && selectedSquare?.col === col) {
                setSelectedSquare(null);
            } else {
                setSelectedSquare({row, col});
            }
            return;
        }

        setSelectedSquare(null);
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
                        flipped={flipped}
                        selectedSquare={selectedSquare}
                        validTargets={validTargets}
                        playableSquares={playableSquares}
                        capturableSquares={capturableSquares}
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