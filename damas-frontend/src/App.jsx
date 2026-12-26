import {BrowserRouter, Route, Routes} from 'react-router-dom';
import {lazy, Suspense} from 'react';

const Home = lazy(() => import('./pages/Home/Home'));
const Game = lazy(() => import('./pages/Game/Game'));

function App() {
    return (
        <BrowserRouter>
            <Suspense fallback={<div style={{padding: 24, textAlign: 'center'}}>Carregando...</div>}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/room/:roomCode" element={<Game />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}

export default App;
