package com.damaslan.backend.game;

import lombok.Getter;

import java.util.Objects;

@Getter
public class Piece {
    private final PieceColor color;
    private final PieceType type;

    public Piece(PieceColor color, PieceType type) {
        this.color = Objects.requireNonNull(color, "Piece color cannot be null");
        this.type = Objects.requireNonNull(type, "Piece type cannot be null");
    }

    public boolean isQueen() {
        return type == PieceType.QUEEN;
    }

    public Piece promote() {
        return new Piece(color, PieceType.QUEEN);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Piece piece)) return false;
        return color == piece.color && type == piece.type;
    }

    @Override
    public int hashCode() {
        return Objects.hash(color, type);
    }

    @Override
    public String toString() {
        String symbol = color == PieceColor.WHITE ? "W" : "B";
        return type == PieceType.QUEEN ? symbol + "K" : symbol;
    }
}
