package com.damaslan.backend.dto;

import com.damaslan.backend.game.Piece;
import com.damaslan.backend.game.PieceColor;
import com.damaslan.backend.game.PieceType;

public record PieceDto(
        PieceColor color, PieceType type
) {
    public static PieceDto from(Piece piece) {
        if (piece == null) {
            return null;
        }
        return new PieceDto(piece.getColor(), piece.getType());
    }
}
