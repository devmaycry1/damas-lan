package com.damaslan.backend.model;

import com.damaslan.backend.game.Board;
import com.damaslan.backend.game.Game;
import com.damaslan.backend.game.GameStatus;
import com.damaslan.backend.game.PieceColor;

import java.util.Optional;

public class Room {
    private final String roomCode;
    private final Game game;
    private final String whitePlayerToken;
    private final String whiteNickname;
    private String blackPlayerToken;
    private String blackNickname;

    public Room(String roomCode, String whitePlayerToken, String whiteNickname) {
        this.roomCode = roomCode;
        this.game = new Game(Board.createInitialBoard(), PieceColor.WHITE, GameStatus.WAITING);
        this.whitePlayerToken = whitePlayerToken;
        this.whiteNickname = whiteNickname;
    }
    public Room(String roomCode, String whitePlayerToken, String whiteNickname, Game game) {
        this.roomCode = roomCode;
        this.game = game;
        this.whitePlayerToken = whitePlayerToken;
        this.whiteNickname = whiteNickname;
    }

    public void restoreBlackPlayer(String playerToken, String nickname) {
        this.blackPlayerToken = playerToken;
        this.blackNickname = nickname;
    }

    public String getRoomCode() {
        return roomCode;
    }

    public Game getGame() {
        return game;
    }

    public String getWhitePlayerToken() {
        return whitePlayerToken;
    }

    public String getWhiteNickname() {
        return whiteNickname;
    }

    public String getBlackPlayerToken() {
        return blackPlayerToken;
    }

    public String getBlackNickname() {
        return blackNickname;
    }

    public boolean isFull() {
        return blackPlayerToken != null;
    }

    public void joinAsBlack(String playerToken, String nickname) {
        if (isFull()) {
            throw new IllegalStateException("Room is already full");
        }
        this.blackPlayerToken = playerToken;
        this.blackNickname = nickname;
        this.game.start();
    }

    public Optional<PieceColor> getColorForToken(String playerToken) {
        if (playerToken == null || playerToken.isBlank()) {
            return Optional.empty();
        }
        if (playerToken.equals(whitePlayerToken)) {
            return Optional.of(PieceColor.WHITE);
        }
        if (playerToken.equals(blackPlayerToken)) {
            return Optional.of(PieceColor.BLACK);
        }
        return Optional.empty();
    }
}
