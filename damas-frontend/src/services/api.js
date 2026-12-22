// api.js
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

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

export function createRoom(nickname) {
    return request('/rooms', {
        method: 'POST',
        body: JSON.stringify({nickname}),
    });
}

export function joinRoom(roomCode, nickname) {
    return request(`/rooms/${roomCode.trim().toUpperCase()}/join`, {
        method: 'POST',
        body: JSON.stringify({nickname}),
    });
}

export function leaveRoom(roomCode, playerToken) {
    return request(`/rooms/${roomCode.trim().toUpperCase()}/leave`, {
        method: 'POST',
        body: JSON.stringify({playerToken}),
    });
}

export function fetchRoom(roomCode) {
    return request(`/rooms/${roomCode.trim().toUpperCase()}`);
}