import {useState} from 'react';
import {
    Alert,
    Button,
    Divider,
    Paper,
    TextField,
    Typography,
} from '@mui/material';
import {useNavigate} from 'react-router-dom';
import {createRoom, joinRoom} from '../../services/api';
import styles from './Home.module.css';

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
        <main className={styles.container}>
            <Paper elevation={2} className={styles.card}>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                    Damas LAN
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    Partidas de damas brasileiras (8×8) em tempo real na sua rede local.
                </Typography>

                <div className={styles.form}>
                    <TextField
                        label="Seu apelido (opcional)"
                        variant="outlined"
                        size="small"
                        fullWidth
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        inputProps={{maxLength: 20}}
                    />

                    <Button
                        variant="contained"
                        size="large"
                        onClick={handleCreateRoom}
                        disabled={loading}
                    >
                        Criar Nova Sala
                    </Button>

                    <Divider>ou</Divider>

                    <form className={styles.joinRow} onSubmit={handleJoinRoom}>
                        <TextField
                            label="Código da sala"
                            variant="outlined"
                            size="small"
                            fullWidth
                            value={roomCode}
                            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                            inputProps={{maxLength: 6}}
                        />
                        <Button
                            type="submit"
                            variant="outlined"
                            disabled={loading}
                            sx={{whiteSpace: 'nowrap'}}
                        >
                            Entrar
                        </Button>
                    </form>
                </div>

                {error && (
                    <Alert severity="error" className={styles.error}>
                        {error}
                    </Alert>
                )}
            </Paper>
        </main>
    );
}

export default Home;