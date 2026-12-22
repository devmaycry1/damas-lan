import {Button, Paper, Typography} from '@mui/material';
import {useNavigate} from 'react-router-dom';
import styles from './Home.module.css';

function Home() {
    const navigate = useNavigate();

    return (
        <main className={styles.container}>
            <Paper elevation={2} className={styles.card}>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                    Damas LAN
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    Partidas de damas brasileiras (8×8) na sua rede local.
                </Typography>

                <div className={styles.actions}>
                    <Button
                        variant="contained"
                        size="large"
                        onClick={() => navigate('/game')}
                    >
                        Jogar Agora
                    </Button>
                </div>
            </Paper>
        </main>
    );
}

export default Home;