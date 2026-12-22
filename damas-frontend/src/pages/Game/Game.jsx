import {useEffect, useMemo, useState} from 'react';
import {Alert, Button, Chip, CircularProgress, Paper, Typography} from '@mui/material';
import {useNavigate} from 'react-router-dom';
import Board from '../../components/Board/Board.jsx';
import {fetchGame, resetGame, sendMove} from '../../services/api.js';
import styles from './Game.module.css';

function Game() {
    const navigate = useNavigate();
    const [game, setGame] = useState(null);
    const [selectedSquare, setSelectedSquare] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState({
        severity: 'info',
        text: 'Selecione uma peça clara para iniciar.',
    });

    useEffect(() => {
        loadGame();
    }, []);

    async function loadGame() {
        setLoading(true);
        try {
            const data = await fetchGame();
            setGame(data);
            setSelectedSquare(null);
            setFeedback({
                severity: 'info',
                text: getStatusMessage(data),
            });
        } catch (error) {
            setFeedback({
                severity: 'error',
                text: `Não foi possível conectar ao servidor: ${error.message}`,
            });
        } finally {
            setLoading(false);
        }
    }

    function getStatusMessage(data) {
        if (data.status === 'FINISHED') {
            return `Fim de jogo! Vitória das peças ${data.winner === 'WHITE' ? 'claras' : 'escuras'}.`;
        }
        return `Vez das peças ${data.currentTurn === 'WHITE' ? 'claras' : 'escuras'}.`;
    }

    const validTargets = useMemo(() => {
        if (!game || !selectedSquare) return [];
        return game.legalMoves
            .filter(
                (move) =>
                    move.from.row === selectedSquare.row &&
                    move.from.col === selectedSquare.col
            )
            .map((move) => move.to);
    }, [game, selectedSquare]);

    async function handleSquareClick(row, col) {
        if (!game || submitting || game.status !== 'IN_PROGRESS') return;

        const clickedPiece = game.board[row][col];

        // Se já há uma peça selecionada e clicou em uma casa vazia, envia a intenção ao backend
        if (selectedSquare && !clickedPiece) {
            setSubmitting(true);
            try {
                const updatedGame = await sendMove(selectedSquare, {row, col});
                setGame(updatedGame);
                setSelectedSquare(null);
                setFeedback({
                    severity: updatedGame.status === 'FINISHED' ? 'success' : 'info',
                    text: getStatusMessage(updatedGame),
                });
            } catch (error) {
                setFeedback({
                    severity: 'warning',
                    text: error.message,
                });
            } finally {
                setSubmitting(false);
            }
            return;
        }

        // Seleção de peça do jogador da vez
        if (clickedPiece && clickedPiece.color === game.currentTurn) {
            if (selectedSquare?.row === row && selectedSquare?.col === col) {
                setSelectedSquare(null);
            } else {
                setSelectedSquare({row, col});
            }
            return;
        }

        if (clickedPiece) {
            setFeedback({
                severity: 'warning',
                text: `Agora é a vez das peças ${game.currentTurn === 'WHITE' ? 'claras' : 'escuras'}.`,
            });
        }
    }

    async function handleReset() {
        setSubmitting(true);
        try {
            const updatedGame = await resetGame();
            setGame(updatedGame);
            setSelectedSquare(null);
            setFeedback({
                severity: 'info',
                text: 'Partida reiniciada. Vez das peças claras.',
            });
        } catch (error) {
            setFeedback({
                severity: 'error',
                text: `Erro ao reiniciar: ${error.message}`,
            });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className={styles.container}>
            <div className={styles.header}>
                <Button variant="text" onClick={() => navigate('/')}>
                    ← Voltar
                </Button>
                <Typography variant="h6" fontWeight={700}>
                    Damas LAN
                </Typography>
                <Button
                    variant="outlined"
                    size="small"
                    onClick={handleReset}
                    disabled={loading || submitting}
                >
                    Reiniciar
                </Button>
            </div>

            {loading && <CircularProgress sx={{mt: 4}}/>}

            {!loading && game && (
                <>
                    <Paper elevation={1} className={styles.statusBar}>
                        <Typography variant="body2" fontWeight={600}>
                            {game.status === 'FINISHED' ? 'Resultado:' : 'Vez atual:'}
                        </Typography>
                        <Chip
                            label={
                                game.status === 'FINISHED'
                                    ? `Vencedor: ${game.winner === 'WHITE' ? 'Claras' : 'Escuras'}`
                                    : game.currentTurn === 'WHITE'
                                        ? 'Peças Claras'
                                        : 'Peças Escuras'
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