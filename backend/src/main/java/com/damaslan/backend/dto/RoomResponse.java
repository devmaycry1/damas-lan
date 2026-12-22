package com.damaslan.backend.dto;

import com.damaslan.backend.game.PieceColor;
import com.damaslan.backend.model.Room;

public record RoomResponse(
        String roomCode,
        String whiteNickname,
        String blackNickname,
        boolean full,
        PieceColor playerColor,
        String playerToken,
        GameResponse game
) {
    public static RoomResponse publicState(Room room) {
        return new RoomResponse(
                room.getRoomCode(),
                room.getWhiteNickname(),
                room.getBlackNickname(),
                room.isFull(),
                null,
                null,
                GameResponse.from(room.getGame())
        );
    }

    public static RoomResponse forPlayer(Room room, PieceColor color, String playerToken) {
        return new RoomResponse(
                room.getRoomCode(),
                room.getWhiteNickname(),
                room.getBlackNickname(),
                room.isFull(),
                color,
                playerToken,
                GameResponse.from(room.getGame())
        );
    }
}
