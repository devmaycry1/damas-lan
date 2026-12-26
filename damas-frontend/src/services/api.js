// api.js
const DEFAULT_API_URL =
    typeof window !== 'undefined'
        ? `${window.location.protocol}//${window.location.hostname}:8080/api`
        : 'http://localhost:8080/api';
const API_BASE_URL = import.meta.env.VITE_API_URL || DEFAULT_API_URL;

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

export function createRoom(nickname, options = {}) {
    return request('/rooms', {
        method: 'POST',
        body: JSON.stringify({nickname}),
        ...options,
    });
}

export function joinRoom(roomCode, nickname, options = {}) {
    return request(`/rooms/${roomCode.trim().toUpperCase()}/join`, {
        method: 'POST',
        body: JSON.stringify({nickname}),
        ...options,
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

export function offerDraw(roomCode, playerToken) {
    return request(`/rooms/${roomCode.trim().toUpperCase()}/draw/offer`, {
        method: 'POST',
        body: JSON.stringify({playerToken}),
    });
}

export function acceptDraw(roomCode, playerToken) {
    return request(`/rooms/${roomCode.trim().toUpperCase()}/draw/accept`, {
        method: 'POST',
        body: JSON.stringify({playerToken}),
    });
}

export function declineDraw(roomCode, playerToken) {
    return request(`/rooms/${roomCode.trim().toUpperCase()}/draw/decline`, {
        method: 'POST',
        body: JSON.stringify({playerToken}),
    });
}