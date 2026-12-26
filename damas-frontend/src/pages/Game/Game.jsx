import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
    Alert,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Snackbar,
    TextField,
} from '@mui/material';
import {useNavigate, useParams} from 'react-router-dom';
import Board from '../../components/Board/Board';
import EndGameOverlay from '../../components/EndGameOverlay/EndGameOverlay';
import {fetchRoom, joinRoom, leaveRoom, offerDraw, acceptDraw, declineDraw} from '../../services/api';
import {createRoomSocket, sendRoomMove} from '../../services/socket';
import {
    playCaptureSound,
    playDefeatSound,
    playDrawSound,
    playMoveSound,
    playPromotionSound,
    playQueenCaptureSound,
    prefersReducedMotion,
    playVictorySound,
} from '../../utils/soundUtils';
import {requestWithTimeout} from '../../utils/requestWithTimeout';
import styles from './Game.module.css';

const INITIAL_PIECES_PER_SIDE = 12;

function getStatusBanner(roomData, session, connected) {
    if (!roomData?.game) {
        return {
            title: 'Conectando à sala...',
            subtitle: 'Aguarde um instante.',
        };
    }

    const game = roomData.game;
    if (game.status === 'WAITING') {
        return {
            title: 'Aguardando adversário',
            subtitle: `Compartilhe o código ${roomData.roomCode} ou o link de convite.`,
        };
    }
    if (game.status === 'FINISHED') {
        if (
            game.endReason === 'DRAW_AGREEMENT' ||
            game.endReason === 'DRAW_REPETITION' ||
            game.endReason === 'DRAW_20_MOVES' ||
            !game.winner
        ) {
            const drawReasons = {
                DRAW_AGREEMENT: 'Partida encerrada por comum acordo.',
                DRAW_REPETITION: 'Tripla repetição de posição.',
                DRAW_20_MOVES: 'Regra dos 20 lances de damas sem captura.',
            };
            return {
                title: 'Empate!',
                subtitle: drawReasons[game.endReason] || 'Partida empatada.',
            };
        }
        const winnerLabel = game.winner === 'WHITE' ? 'claras' : 'escuras';
        const reasonText =
            game.endReason === 'FORFEIT'
                ? 'Partida encerrada por desistência.'
                : 'O adversário ficou sem jogadas.';
        return {
            title: `Vitória das ${winnerLabel}!`,
            subtitle: reasonText,
        };
    }

    const isObserver = !session?.playerToken;
    const isMyTurn = !isObserver && session.playerColor === game.currentTurn;
    const hasMandatoryCapture =
        isMyTurn && game.legalMoves?.some((move) => move.capturedPositions?.length > 0);

    if (isObserver) {
        return {
            title: `Vez das ${game.currentTurn === 'WHITE' ? 'claras' : 'escuras'}`,
            subtitle: connected
                ? 'Você está observando esta partida.'
                : 'Reconectando ao servidor...',
        };
    }

    if (hasMandatoryCapture) {
        return {
            title: 'Sua vez: captura obrigatória',
            subtitle: 'Mova a peça com anel dourado para a casa marcada.',
        };
    }

    if (isMyTurn) {
        return {
            title: 'Sua vez',
            subtitle: 'Escolha uma peça com anel dourado para jogar.',
        };
    }

    const turnColorLabel = game.currentTurn === 'WHITE' ? 'claras' : 'escuras';
    return {
        title: `Vez das ${turnColorLabel}`,
        subtitle: connected
            ? 'Aguardando a jogada do adversário.'
            : 'Reconectando ao servidor...',
    };
}

function countRemainingPieces(board) {
    let white = 0;
    let black = 0;
    if (!board) return {white, black};

    board.forEach((row) => {
        row.forEach((piece) => {
            if (piece?.color === 'WHITE') white += 1;
            if (piece?.color === 'BLACK') black += 1;
        });
    });
    return {white, black};
}

function copyTextFallback(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    try {
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        document.body.removeChild(textarea);
    }
}

async function copyToClipboard(text) {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            return copyTextFallback(text);
        }
    }
    return copyTextFallback(text);
}

function snapshotGame(game) {
    return {
        ...game,
        board: game.board.map((row) =>
            row.map((piece) => (piece ? {...piece} : null))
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
        piece.type !== 'QUEEN' && to.row === promotionRow
            ? {...piece, type: 'QUEEN'}
            : piece;

    return {
        ...game,
        board,
        currentTurn: game.currentTurn === 'WHITE' ? 'BLACK' : 'WHITE',
        lastMove: move,
        legalMoves: [],
        moveCount: game.moveCount + 1,
    };
}

function countQueens(board, color) {
    if (!board || !color) return 0;
    let total = 0;
    board.forEach((row) => {
        row.forEach((piece) => {
            if (piece?.color === color && piece?.type === 'QUEEN') {
                total += 1;
            }
        });
    });
    return total;
}

function PlayerCard({name, pieceColor, capturedCount, isActive, className}) {
    const capturedCircleClass =
        pieceColor === 'WHITE' ? styles.capturedBlackDot : styles.capturedWhiteDot;
    const colorLabel = pieceColor === 'WHITE' ? 'claras' : 'escuras';

    return (
        <div
            className={`${styles.playerCard} ${isActive ? styles.playerCardActive : ''} ${
                className || ''
            }`}
        >
            <div
                className={`${styles.cardDisc} ${
                    pieceColor === 'WHITE' ? styles.cardDiscWhite : styles.cardDiscBlack
                }`}
                aria-hidden="true"
            />
            <div className={styles.cardInfo}>
                <div className={styles.cardHeading}>
                    <b className={styles.cardName} title={name}>
                        <span className={styles.cardNickname}>{name}</span>
                        <span className={styles.cardColor}>({colorLabel})</span>
                    </b>
                </div>
                <div className={styles.cardDetails}>
                    <div
                        className={styles.capturedRow}
                        role="img"
                        aria-label={`${capturedCount} ${capturedCount === 1 ? 'peça capturada' : 'peças capturadas'}`}
                    >
                        {Array.from({length: capturedCount}, (_, idx) => (
                            <span key={idx} className={capturedCircleClass}/>
                        ))}
                    </div>
                    <span className={styles.capturedTextDesktop}>
                        capturou {capturedCount} {capturedCount === 1 ? 'peça' : 'peças'}
                    </span>
                </div>
            </div>
        </div>
    );
}

function Game() {
    const {roomCode} = useParams();
    const navigate = useNavigate();
    const socketRef = useRef(null);
    const pendingMoveRef = useRef(null);
    const latestServerMoveCountRef = useRef(-1);
    const animatedMoveCountRef = useRef(-1);
    const prevBoardRef = useRef(null);
    const animTimersRef = useRef([]);
    const soundEnabledRef = useRef(false);
    const previousGameStatusRef = useRef(null);
    const pendingEndSoundRef = useRef(false);
    const hasConnectedRef = useRef(false);
    const disconnectedRef = useRef(false);
    const suppressEndSoundRef = useRef(false);
    const joiningInviteRef = useRef(false);

    const normalizedCode = (roomCode || '').trim().toUpperCase();
    const [sessionVersion, setSessionVersion] = useState(0);
    const session = useMemo(() => {
        void sessionVersion;
        try {
            const raw = sessionStorage.getItem(`damas_session_${normalizedCode}`);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }, [normalizedCode, sessionVersion]);

    const [room, setRoom] = useState(null);
    const [selectedSquare, setSelectedSquare] = useState(null);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [soundEnabled, setSoundEnabled] = useState(false);
    const [animState, setAnimState] = useState(null);
    const [promotedSquare, setPromotedSquare] = useState(null);
    const [shakeBoard, setShakeBoard] = useState(false);
    const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
    const [observingOnly, setObservingOnly] = useState(false);
    const [inviteNickname, setInviteNickname] = useState('');
    const [joiningInvite, setJoiningInvite] = useState(false);
    const [inviteSlowRequest, setInviteSlowRequest] = useState(false);
    const [inviteError, setInviteError] = useState('');
    const [snackbar, setSnackbar] = useState({open: false, message: '', severity: 'info'});

    useEffect(() => {
        soundEnabledRef.current = soundEnabled;
    }, [soundEnabled]);

    const clearAnimationTimers = useCallback(() => {
        animTimersRef.current.forEach((id) => clearTimeout(id));
        animTimersRef.current = [];
    }, []);

    const runMoveAnimation = useCallback((move, boardBefore, boardAfter) => {
        clearAnimationTimers();
        if (!move || !boardBefore) return;

        const path = move.path?.length >= 2 ? move.path : [move.from, move.to];
        const captured = move.capturedPositions || [];
        const capturedQueen = captured.some(
            ({row, col}) => boardBefore?.[row]?.[col]?.type === 'QUEEN'
        );
        const startPiece = boardBefore?.[move.from.row]?.[move.from.col];
        const endPiece = boardAfter?.[move.to.row]?.[move.to.col];
        const wasPromoted = startPiece?.type === 'PAWN' && endPiece?.type === 'QUEEN';

        if (prefersReducedMotion() || !startPiece) {
            if (soundEnabledRef.current) {
                if (capturedQueen) playQueenCaptureSound();
                else if (captured.length > 0) playCaptureSound();
                else playMoveSound();
                if (wasPromoted) playPromotionSound();
            }
            if (wasPromoted) {
                setPromotedSquare(move.to);
                const promoTimer = setTimeout(() => setPromotedSquare(null), 700);
                animTimersRef.current.push(promoTimer);
            }
            return;
        }

        const animBoard = boardBefore.map((row) => row.slice());
        animBoard[move.from.row][move.from.col] = null;

        setAnimState({
            board: animBoard,
            movingPiece: {...startPiece, row: path[0].row, col: path[0].col},
            capturingSquares: [],
        });

        const hopDuration = 320;
        for (let step = 1; step < path.length; step++) {
            const delay = (step - 1) * hopDuration + 20;
            const targetPos = path[step];
            const timerId = setTimeout(() => {
                setAnimState((prev) =>
                    prev
                        ? {
                            ...prev,
                            movingPiece: {
                                ...prev.movingPiece,
                                row: targetPos.row,
                                col: targetPos.col,
                            },
                        }
                        : prev
                );
                if (soundEnabledRef.current) {
                    if (captured.length > 0) {
                        if (!capturedQueen) playCaptureSound();
                    } else {
                        playMoveSound();
                    }
                }
            }, delay);
            animTimersRef.current.push(timerId);
        }

        const landDelay = (path.length - 1) * hopDuration + 40;
        const landTimer = setTimeout(() => {
            setAnimState((prev) =>
                prev
                    ? {
                        ...prev,
                        capturingSquares: captured,
                    }
                    : prev
            );
            if (capturedQueen && soundEnabledRef.current) {
                playQueenCaptureSound();
            }
        }, landDelay);
        animTimersRef.current.push(landTimer);

        const finishDelay = landDelay + (captured.length > 0 ? 380 : 80);
        const finishTimer = setTimeout(() => {
            setAnimState(null);
            if (wasPromoted) {
                setPromotedSquare(move.to);
                if (soundEnabledRef.current) {
                    playPromotionSound();
                }
                const promoTimer = setTimeout(() => setPromotedSquare(null), 720);
                animTimersRef.current.push(promoTimer);
            }
        }, finishDelay);
        animTimersRef.current.push(finishTimer);
    }, [clearAnimationTimers]);

    function showToast(message, severity = 'info') {
        setSnackbar({open: true, message, severity});
    }

    async function performLeave() {
        if (session?.playerToken && room?.game?.status === 'IN_PROGRESS') {
            try {
                await leaveRoom(normalizedCode, session.playerToken);
            } catch {
                // permite sair mesmo se a chamada falhar
            }
        }
        sessionStorage.removeItem(`damas_session_${normalizedCode}`);
        navigate('/');
    }

    function handleLeaveClick() {
        if (session?.playerToken && room?.game?.status === 'IN_PROGRESS') {
            setLeaveDialogOpen(true);
            return;
        }
        void performLeave();
    }

    async function handleOfferDraw() {
        if (!session?.playerToken || game?.status !== 'IN_PROGRESS') return;
        try {
            await offerDraw(normalizedCode, session.playerToken);
            showToast('Pedido de empate enviado ao adversário.', 'info');
        } catch (err) {
            showToast(err.message, 'warning');
        }
    }

    async function handleAcceptDraw() {
        if (!session?.playerToken) return;
        try {
            await acceptDraw(normalizedCode, session.playerToken);
        } catch (err) {
            showToast(err.message, 'warning');
        }
    }

    async function handleDeclineDraw() {
        if (!session?.playerToken) return;
        try {
            await declineDraw(normalizedCode, session.playerToken);
        } catch (err) {
            showToast(err.message, 'warning');
        }
    }

    async function handleInviteJoin(event) {
        event.preventDefault();
        if (joiningInviteRef.current) return;
        joiningInviteRef.current = true;
        setInviteError('');
        setInviteSlowRequest(false);
        setJoiningInvite(true);
        try {
            const data = await requestWithTimeout(
                (signal) =>
                    joinRoom(normalizedCode, inviteNickname.trim() || undefined, {signal}),
                () => setInviteSlowRequest(true)
            );
            const newSession = {
                playerToken: data.playerToken,
                playerColor: data.playerColor,
                nickname:
                    data.playerColor === 'WHITE' ? data.whiteNickname : data.blackNickname,
            };
            sessionStorage.setItem(
                `damas_session_${data.roomCode}`,
                JSON.stringify(newSession)
            );
            setSessionVersion((prev) => prev + 1);
            previousGameStatusRef.current = data.game.status;
            setRoom(data);
        } catch (err) {
            setInviteError(err.message);
        } finally {
            joiningInviteRef.current = false;
            setJoiningInvite(false);
        }
    }

    useEffect(() => {
        let active = true;
        pendingMoveRef.current = null;
        latestServerMoveCountRef.current = -1;
        animatedMoveCountRef.current = -1;
        previousGameStatusRef.current = null;
        pendingEndSoundRef.current = false;
        hasConnectedRef.current = false;
        disconnectedRef.current = false;
        suppressEndSoundRef.current = false;

        function applyRoomSnapshot(updatedRoom, {isResync = false} = {}) {
            if (!active || !updatedRoom?.game) return;

            const moveCount = updatedRoom.game.moveCount;
            const isFinished = updatedRoom.game.status === 'FINISHED';
            const pendingMove = pendingMoveRef.current;


            if (!isFinished && moveCount < latestServerMoveCountRef.current) return;
            if (!isFinished && !isResync && pendingMove && moveCount <= pendingMove.previousMoveCount) {
                return;
            }

            const previousStatus = previousGameStatusRef.current;
            const suppressEndSound = suppressEndSoundRef.current;
            suppressEndSoundRef.current = false;
            previousGameStatusRef.current = updatedRoom.game.status;

            if (
                previousStatus === 'IN_PROGRESS' &&
                isFinished &&
                !suppressEndSound
            ) {
                pendingEndSoundRef.current = true;
            }

            const boardBefore = prevBoardRef.current;
            latestServerMoveCountRef.current = Math.max(
                latestServerMoveCountRef.current,
                moveCount
            );
            pendingMoveRef.current = null;
            prevBoardRef.current = updatedRoom.game.board;

            if (isResync || (isFinished && pendingMove)) {
                clearAnimationTimers();
                setAnimState(null);
                animatedMoveCountRef.current = Math.max(
                    animatedMoveCountRef.current,
                    moveCount
                );
            } else if (
                updatedRoom.game.lastMove &&
                moveCount > animatedMoveCountRef.current
            ) {
                animatedMoveCountRef.current = moveCount;
                runMoveAnimation(
                    updatedRoom.game.lastMove,
                    boardBefore,
                    updatedRoom.game.board
                );
            }

            setRoom(updatedRoom);
            setSelectedSquare(null);
        }

        async function init() {
            setLoading(true);
            setLoadError('');
            try {
                const data = await fetchRoom(normalizedCode);
                if (!active) return;
                if (data.game.moveCount < latestServerMoveCountRef.current) return;
                latestServerMoveCountRef.current = Math.max(
                    latestServerMoveCountRef.current,
                    data.game.moveCount
                );
                animatedMoveCountRef.current = Math.max(
                    animatedMoveCountRef.current,
                    data.game.moveCount
                );
                if (previousGameStatusRef.current === null) {
                    previousGameStatusRef.current = data.game.status;
                }
                prevBoardRef.current = data.game.board;
                setRoom(data);
            } catch (err) {
                if (!active) return;
                setLoadError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        }

        void init();

        const client = createRoomSocket({
            roomCode: normalizedCode,
            onConnect: async () => {
                const isReconnect = hasConnectedRef.current && disconnectedRef.current;
                hasConnectedRef.current = true;
                disconnectedRef.current = false;
                setConnected(true);

                if (isReconnect) {
                    suppressEndSoundRef.current = true;
                    pendingMoveRef.current = null;
                    try {
                        const freshRoom = await fetchRoom(normalizedCode);
                        applyRoomSnapshot(freshRoom, {isResync: true});
                    } catch {
                        // mantém o estado atual se o ressincronismo falhar temporariamente
                    }
                }
            },
            onDisconnect: () => {
                disconnectedRef.current = true;
                setConnected(false);
            },
            onRoomUpdate: (updatedRoom) => {
                applyRoomSnapshot(updatedRoom);
            },
            onMoveRejected: () => {
                if (!active) return;
                clearAnimationTimers();
                setAnimState(null);
                const pendingMove = pendingMoveRef.current;
                if (pendingMove) {
                    pendingMoveRef.current = null;
                    animatedMoveCountRef.current = pendingMove.previousMoveCount;
                    prevBoardRef.current = pendingMove.previousGame.board;
                    setRoom((currentRoom) =>
                        currentRoom
                            ? {...currentRoom, game: pendingMove.previousGame}
                            : currentRoom
                    );
                    setSelectedSquare(null);
                }
                setShakeBoard(true);
                setTimeout(() => setShakeBoard(false), 380);
            },
            onError: (errorMsg) => {
                if (!active) return;
                showToast(errorMsg, 'warning');
            },
        });

        socketRef.current = client;

        return () => {
            active = false;
            clearAnimationTimers();
            void client.deactivate();
        };
    }, [normalizedCode, clearAnimationTimers, runMoveAnimation]);

    const game = room?.game;

    const hasMyDrawOffer =
        game?.status === 'IN_PROGRESS' &&
        Boolean(session?.playerToken) &&
        game.drawOfferedBy === session.playerColor;

    const hasIncomingDrawOffer =
        game?.status === 'IN_PROGRESS' &&
        Boolean(session?.playerToken) &&
        Boolean(game.drawOfferedBy) &&
        game.drawOfferedBy !== session.playerColor;

    const myColor = session?.playerColor || 'WHITE';
    const flipped = session?.playerColor === 'BLACK';
    const isMyTurn =
        game?.status === 'IN_PROGRESS' &&
        Boolean(session?.playerToken) &&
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
            showToast('Você está apenas observando esta sala.', 'info');
            return;
        }

        if (!isMyTurn) {
            showToast('Aguarde a sua vez de jogar.', 'warning');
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
                animatedMoveCountRef.current = optimisticGame.moveCount;
                prevBoardRef.current = optimisticGame.board;
                runMoveAnimation(
                    optimisticGame.lastMove,
                    previousGame.board,
                    optimisticGame.board
                );
                setRoom((currentRoom) =>
                    currentRoom ? {...currentRoom, game: optimisticGame} : currentRoom
                );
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
                showToast(err.message, 'error');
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
                    showToast('Captura obrigatória! Escolha uma peça com anel dourado.', 'warning');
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

    async function handleCopyInviteLink() {
        const inviteUrl = `${window.location.origin}/room/${normalizedCode}`;
        const copied = await copyToClipboard(inviteUrl);
        if (copied) {
            showToast('Link de convite copiado!', 'success');
        } else {
            showToast(`Link da sala: ${inviteUrl}`, 'info');
        }
    }

    const remaining = countRemainingPieces(game?.board);
    const whiteCaptured = INITIAL_PIECES_PER_SIDE - remaining.black;
    const blackCaptured = INITIAL_PIECES_PER_SIDE - remaining.white;

    const bottomColor = myColor;
    const topColor = bottomColor === 'WHITE' ? 'BLACK' : 'WHITE';

    const bottomName = session?.playerToken
        ? 'Você'
        : bottomColor === 'WHITE'
            ? room?.whiteNickname || 'Jogador 1'
            : room?.blackNickname || 'Aguardando...';
    const topName =
        topColor === 'WHITE'
            ? room?.whiteNickname || 'Jogador 1'
            : room?.blackNickname || 'Aguardando...';

    const bottomCaptured = bottomColor === 'WHITE' ? whiteCaptured : blackCaptured;
    const topCaptured = topColor === 'WHITE' ? whiteCaptured : blackCaptured;

    const isBottomActive = game?.status === 'IN_PROGRESS' && game.currentTurn === bottomColor;
    const isTopActive = game?.status === 'IN_PROGRESS' && game.currentTurn === topColor;

    const statusBanner = getStatusBanner(room, session, connected);
    const needsInviteJoin =
        !loading && room && game?.status === 'WAITING' && !session?.playerToken && !observingOnly;

    const lastMoveSquares = useMemo(() => {
        if (!game?.lastMove) return [];
        return [game.lastMove.from, game.lastMove.to];
    }, [game]);

    const showEndOverlay = game?.status === 'FINISHED' && !animState && !promotedSquare;
    useEffect(() => {
        if (!showEndOverlay || !pendingEndSoundRef.current) return undefined;

        const timer = setTimeout(() => {
            pendingEndSoundRef.current = false;
            if (!session?.playerToken || !soundEnabledRef.current) return;

            const isDraw =
                game?.endReason === 'DRAW_AGREEMENT' ||
                game?.endReason === 'DRAW_REPETITION' ||
                game?.endReason === 'DRAW_20_MOVES' ||
                !game?.winner;

            if (isDraw) playDrawSound();
            else if (session.playerColor === game.winner) playVictorySound();
            else playDefeatSound();
        }, 950);
        return () => clearTimeout(timer);
    }, [showEndOverlay, game?.winner, game?.endReason, session?.playerColor, session?.playerToken]);

    const statsColor = session?.playerColor || game?.winner || 'WHITE';
    const endOverlayCaptures = statsColor === 'WHITE' ? whiteCaptured : blackCaptured;
    const endOverlayQueens = countQueens(game?.board, statsColor);

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <Button
                    variant="outlined"
                    onClick={handleLeaveClick}
                    className={`${styles.headerBtn} ${styles.mobileLeaveBtn}`}
                >
                    Sair
                </Button>

                <div className={styles.headerBrand}>
                    <h1 className={styles.headerTitle}>Damas LAN</h1>
                    <span className={styles.headerRoomMobile}>Sala {normalizedCode}</span>
                </div>

                <b className={styles.headerRoomDesktop}>Sala {normalizedCode}</b>

                <div className={styles.headerActionsDesktop}>
                    <Button
                        variant="outlined"
                        onClick={() => setSoundEnabled((prev) => !prev)}
                        className={styles.headerBtn}
                    >
                        {soundEnabled ? 'Som ligado' : 'Som desligado'}
                    </Button>
                    <Button
                        variant="outlined"
                        onClick={handleLeaveClick}
                        className={styles.headerBtn}
                    >
                        Sair
                    </Button>
                </div>

                <Button
                    variant="outlined"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    className={`${styles.headerBtn} ${styles.mobileSoundBtn}`}
                    aria-label={soundEnabled ? 'Som ligado' : 'Som desligado'}
                >
                    {soundEnabled ? 'Som ligado' : 'Som desligado'}
                </Button>
            </header>

            {loading && (
                <div className={styles.centerState} role="status" aria-live="polite">
                    <CircularProgress
                        sx={{color: '#FFC94D'}}
                        aria-label="Carregando os dados da sala"
                    />
                </div>
            )}

            {!loading && loadError && (
                <div className={styles.centerState}>
                    <div className={styles.inviteCard}>
                        <Alert severity="error">{loadError}</Alert>
                        <Button variant="contained" onClick={() => navigate('/')} className={styles.goldBtn}>
                            Voltar ao início
                        </Button>
                    </div>
                </div>
            )}

            {!loading && needsInviteJoin && (
                <div className={styles.centerState}>
                    <form className={styles.inviteCard} onSubmit={handleInviteJoin}>
                        <h2 className={styles.inviteTitle}>Entrar na sala {normalizedCode}</h2>
                        <p className={styles.inviteText}>
                            {room.whiteNickname} está aguardando um adversário.
                        </p>
                        <label htmlFor="invite-nickname" className={styles.inviteLabel}>
                            Seu apelido (opcional)
                        </label>
                        <TextField
                            id="invite-nickname"
                            fullWidth
                            value={inviteNickname}
                            onChange={(e) => setInviteNickname(e.target.value)}
                            slotProps={{htmlInput: {maxLength: 20}}}
                        />
                        {inviteError && <Alert severity="error">{inviteError}</Alert>}
                        {inviteSlowRequest && !inviteError && (
                            <Alert severity="info" role="status" aria-live="polite">
                                O servidor está iniciando, pode levar um pouco.
                            </Alert>
                        )}
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={joiningInvite}
                            className={styles.goldBtn}
                            aria-live="polite"
                        >
                            {joiningInvite && (
                                <CircularProgress size={18} color="inherit" aria-hidden="true"/>
                            )}
                            {joiningInvite ? 'Entrando...' : 'Entrar na partida'}
                        </Button>
                        <Button
                            type="button"
                            variant="text"
                            onClick={() => setObservingOnly(true)}
                            disabled={joiningInvite}
                            sx={{color: '#2E5E4E'}}
                        >
                            Apenas observar
                        </Button>
                    </form>
                </div>
            )}

            {!loading && !loadError && room && game && !needsInviteJoin && (
                <div className={styles.arena}>
                    <div className={styles.boardSlot}>
                        <Board
                            board={animState ? animState.board : game.board}
                            flipped={flipped}
                            selectedSquare={animState ? null : selectedSquare}
                            validTargets={animState ? [] : validTargets}
                            playableSquares={animState ? [] : playableSquares}
                            capturableSquares={animState ? [] : capturableSquares}
                            lastMoveSquares={lastMoveSquares}
                            movingPiece={animState?.movingPiece || null}
                            capturingSquares={animState?.capturingSquares || []}
                            promotedSquare={promotedSquare}
                            shake={shakeBoard}
                            overlay={
                                showEndOverlay ? (
                                    <EndGameOverlay
                                        winner={game.winner}
                                        endReason={game.endReason}
                                        playerColor={session?.playerColor || null}
                                        moveCount={game.moveCount}
                                        capturesCount={endOverlayCaptures}
                                        queensCount={endOverlayQueens}
                                        onBackHome={() => navigate('/')}
                                    />
                                ) : null
                            }
                            onSquareClick={handleSquareClick}
                        />
                    </div>

                    <PlayerCard
                        name={topName}
                        pieceColor={topColor}
                        capturedCount={topCaptured}
                        isActive={isTopActive}
                        className={styles.opponentSlot}
                    />

                    <div className={styles.statusSlot} role="status" aria-live="polite">
                        <b className={styles.statusTitle}>{statusBanner.title}</b>
                        <span className={styles.statusSubtitle}>{statusBanner.subtitle}</span>
                    </div>

                    <PlayerCard
                        name={bottomName}
                        pieceColor={bottomColor}
                        capturedCount={bottomCaptured}
                        isActive={isBottomActive}
                        className={styles.selfSlot}
                    />

                    <Button
                        variant="contained"
                        onClick={handleCopyInviteLink}
                        className={styles.inviteBtn}
                    >
                        Copiar link de convite
                    </Button>

                    {game.status === 'IN_PROGRESS' && session?.playerToken && (
                        <Button
                            variant="outlined"
                            onClick={handleOfferDraw}
                            disabled={hasMyDrawOffer || hasIncomingDrawOffer}
                            className={styles.headerBtn}
                        >
                            {hasMyDrawOffer ? 'Empate solicitado...' : 'Pedir empate'}
                        </Button>
                    )}

                    <div className={styles.legend}>
                        <div className={styles.legendItem}>
                            <span className={styles.legendPlayable} aria-hidden="true"/>
                            <span>Pode jogar</span>
                        </div>
                        <div className={styles.legendItem}>
                            <span className={styles.legendCapturable} aria-hidden="true"/>
                            <span>Será capturada</span>
                        </div>
                        <div className={styles.legendItem}>
                            <span className={styles.legendLastMove} aria-hidden="true"/>
                            <span>Última jogada</span>
                        </div>
                    </div>
                </div>
            )}

            <Dialog
                open={leaveDialogOpen}
                onClose={() => setLeaveDialogOpen(false)}
                aria-labelledby="leave-dialog-title"
            >
                <DialogTitle id="leave-dialog-title">Sair da partida?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Se você sair agora, a partida será encerrada por desistência e o adversário vencerá.
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{px: 3, pb: 2}}>
                    <Button onClick={() => setLeaveDialogOpen(false)} sx={{color: '#2E5E4E'}}>
                        Continuar jogando
                    </Button>
                    <Button
                        onClick={performLeave}
                        variant="contained"
                        color="error"
                        sx={{color: '#FFFFFF'}}
                    >
                        Sair da sala
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={Boolean(hasIncomingDrawOffer)}
                onClose={handleDeclineDraw}
                aria-labelledby="draw-dialog-title"
            >
                <DialogTitle id="draw-dialog-title">Pedido de empate</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        O adversário propôs empatar a partida. Você aceita?
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{px: 3, pb: 2}}>
                    <Button onClick={handleDeclineDraw} sx={{color: '#2E5E4E'}}>
                        Recusar
                    </Button>
                    <Button onClick={handleAcceptDraw} variant="contained" className={styles.goldBtn}>
                        Aceitar empate
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={3000}
                onClose={() => setSnackbar((prev) => ({...prev, open: false}))}
                anchorOrigin={{vertical: 'bottom', horizontal: 'center'}}
            >
                <Alert
                    onClose={() => setSnackbar((prev) => ({...prev, open: false}))}
                    severity={snackbar.severity}
                    variant="filled"
                >
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </main>
    );
}

export default Game;