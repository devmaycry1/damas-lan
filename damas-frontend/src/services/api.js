const API_BASE_URL = 'http://localhost:8080/api';

async function request(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers,
        },
        ...options,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(data?.error || 'Erro ao comunicar com o servidor.');
    }

    return data;
}

export function fetchGame() {
    return request('/game');
}

export function sendMove(from, to) {
    return request('/game/moves', {
        method: 'POST',
        body: JSON.stringify({from, to}),
    });
}

export function resetGame() {
    return request('/game/reset', {
        method: 'POST',
    });
}