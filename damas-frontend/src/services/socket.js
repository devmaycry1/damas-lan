import {Client} from '@stomp/stompjs';
import SockJS from 'sockjs-client';

// socket.js
const DEFAULT_WS_URL =
    typeof window !== 'undefined'
        ? `${window.location.protocol}//${window.location.hostname}:8080/ws`
        : 'http://localhost:8080/ws';
const WS_URL = import.meta.env.VITE_WS_URL || DEFAULT_WS_URL;

export function createRoomSocket({
                                     roomCode,
                                     onRoomUpdate,
                                     onMoveRejected,
                                     onError,
                                     onConnect,
                                     onDisconnect,
                                 }) {
    const normalizedCode = roomCode.trim().toUpperCase();

    const client = new Client({
        webSocketFactory: () => new SockJS(WS_URL),
        reconnectDelay: 3000,
        onConnect: () => {
            client.subscribe(`/topic/room/${normalizedCode}`, (message) => {
                const updatedRoom = JSON.parse(message.body);
                onRoomUpdate?.(updatedRoom);
            });

            client.subscribe(`/user/queue/errors`, (message) => {
                const payload = JSON.parse(message.body);
                const errorMsg = payload.error || 'Jogada inválida.';
                onMoveRejected?.(errorMsg);
                onError?.(errorMsg);
            });

            onConnect?.();
        },
        onStompError: (frame) => {
            onError?.(frame.headers?.message || 'Erro na conexão em tempo real.');
        },
        onWebSocketClose: () => {
            onDisconnect?.();
        },
    });

    client.activate();
    return client;
}

export function sendRoomMove(client, roomCode, playerToken, from, to) {
    if (!client || !client.connected) {
        throw new Error('Conexão em tempo real não está ativa.');
    }

    client.publish({
        destination: `/app/room/${roomCode.trim().toUpperCase()}/move`,
        body: JSON.stringify({
            playerToken,
            from,
            to,
        }),
    });
}