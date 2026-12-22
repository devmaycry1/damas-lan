package com.damaslan.backend.service;

import com.damaslan.backend.dto.RoomMoveRequest;
import com.damaslan.backend.dto.RoomResponse;
import com.damaslan.backend.game.PieceColor;
import com.damaslan.backend.model.Room;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RoomService {
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();

    public RoomResponse createRoom(String nickname) {
        String roomCode = generateUniqueCode();
        String playerToken = UUID.randomUUID().toString();
        String safeName = normalizeNickname(nickname, "Jogador 1");

        Room room = new Room(roomCode, playerToken, safeName);
        rooms.put(roomCode, room);

        return RoomResponse.forPlayer(room, PieceColor.WHITE, playerToken);
    }

    public RoomResponse joinRoom(String rawCode, String nickname) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            if (room.isFull()) {
                throw new IllegalStateException("Esta sala já está cheia.");
            }
            String playerToken = UUID.randomUUID().toString();
            String safeName = normalizeNickname(nickname, "Jogador 2");
            room.joinAsBlack(playerToken, safeName);
            return RoomResponse.forPlayer(room, PieceColor.BLACK, playerToken);
        }
    }

    public RoomResponse getRoomState(String rawCode) {
        Room room = getRoomOrThrow(rawCode);
        synchronized (room) {
            return RoomResponse.publicState(room);
        }
    }

    public RoomResponse applyMove(String rawCode, RoomMoveRequest request) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            PieceColor playerColor = room.getColorForToken(request.playerToken())
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            if (room.getGame().getCurrentTurn() != playerColor) {
                throw new IllegalStateException("Aguarde a sua vez de jogar.");
            }

            room.getGame().applyMove(request.from().toPosition(), request.to().toPosition());
            return RoomResponse.publicState(room);
        }
    }

    private Room getRoomOrThrow(String rawCode) {
        String code = rawCode == null ? "" : rawCode.trim().toUpperCase();
        Room room = rooms.get(code);
        if (room == null) {
            throw new IllegalArgumentException("Sala não encontrada: " + code);
        }
        return room;
    }

    private String generateUniqueCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(CODE_LENGTH);
            for (int i = 0; i < CODE_LENGTH; i++) {
                sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (rooms.containsKey(code));
        return code;
    }

    private String normalizeNickname(String nickname, String fallback) {
        if (nickname == null || nickname.isBlank()) {
            return fallback;
        }
        return nickname.trim();
    }
}
