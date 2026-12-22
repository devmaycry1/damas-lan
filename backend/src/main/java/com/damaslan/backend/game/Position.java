package com.damaslan.backend.game;

public record Position(int row, int col) {

    public boolean isValid() {
        return row >= 0 && row < Board.SIZE && col >= 0 && col < Board.SIZE;
    }
}
