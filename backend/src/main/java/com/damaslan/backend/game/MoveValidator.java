package com.damaslan.backend.game;

import java.util.List;
import java.util.Optional;

public class MoveValidator {
    private final GameRules rules;

    public MoveValidator(GameRules rules) {
        this.rules = rules;
    }

    public MoveValidator() {
        this(new GameRules());
    }

    public Optional<Move> findValidMove(Board board, PieceColor playerColor, Position from, Position to) {
        if (from == null || to == null || !from.isValid() || !to.isValid()) {
            return Optional.empty();
        }

        Piece piece = board.getPiece(from);
        if (piece == null || piece.getColor() != playerColor) {
            return Optional.empty();
        }

        List<Move> legalMoves = rules.getLegalMoves(board, playerColor);
        return legalMoves.stream()
                .filter(move -> move.getFrom().equals(from) && move.getTo().equals(to))
                .findFirst();
    }

    public boolean isValidMove(Board board, PieceColor playerColor, Position from, Position to) {
        return findValidMove(board, playerColor, from, to).isPresent();
    }
}
