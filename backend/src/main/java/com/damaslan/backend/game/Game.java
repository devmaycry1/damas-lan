package com.damaslan.backend.game;

import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Getter
@Setter
public class Game {
    private final Board board;
    private final GameRules rules;
    private final MoveValidator validator;
    private final List<Move> moveHistory;

    private PieceColor currentTurn;
    private GameStatus status;
    private PieceColor winner;
    private GameEndReason endReason;
    private int baseMoveCount;

    public Game() {
        this(Board.createInitialBoard(), PieceColor.WHITE, GameStatus.IN_PROGRESS);
    }

    public Game(Board board, PieceColor startingTurn, GameStatus initialStatus) {
        this.board = board;
        this.rules = new GameRules();
        this.validator = new MoveValidator(rules);
        this.moveHistory = new ArrayList<>();
        this.currentTurn = startingTurn;
        this.status = initialStatus;
        this.winner = null;
        this.endReason = null;
        this.baseMoveCount = 0;
    }

    public void forfeit(PieceColor loser) {
        if (status != GameStatus.IN_PROGRESS) {
            return;
        }
        this.status = GameStatus.FINISHED;
        this.winner = (loser == PieceColor.WHITE) ? PieceColor.BLACK : PieceColor.WHITE;
        this.endReason = GameEndReason.FORFEIT;
    }

    public Move applyMove(Position from, Position to) {
        if (status != GameStatus.IN_PROGRESS) {
            throw new IllegalStateException("A partida não está em andamento. Status atual: " + status);
        }

        Move move = validator.findValidMove(board, currentTurn, from, to)
                .orElseThrow(() -> {
                    List<Move> legalMoves = rules.getLegalMoves(board, currentTurn);
                    boolean hasCapture = legalMoves.stream().anyMatch(Move::isCapture);
                    if (hasCapture) {
                        return new IllegalArgumentException(
                                "Captura obrigatória! Você precisa realizar a jogada de maior captura."
                        );
                    }
                    return new IllegalArgumentException(
                            "Jogada inválida de (" + from.row() + ", " + from.col() + ") para (" + to.row() + ", " + to.col() + ")."
                    );
                });

        Piece piece = board.getPiece(move.getFrom());
        board.removePiece(move.getFrom());

        for (Position capturedPos : move.getCapturedPositions()) {
            board.removePiece(capturedPos);
        }

        Piece finalPiece = rules.shouldPromote(piece, move.getTo()) ? piece.promote() : piece;
        board.setPiece(move.getTo(), finalPiece);

        moveHistory.add(move);

        PieceColor nextTurn = currentTurn.opposite();
        if (!rules.hasAnyLegalMove(board, nextTurn)) {
            status = GameStatus.FINISHED;
            winner = currentTurn;
            endReason = GameEndReason.NO_MOVES;
        } else {
            currentTurn = nextTurn;
        }

        return move;
    }

    public void start() {
        if (status == GameStatus.WAITING) {
            status = GameStatus.IN_PROGRESS;
        }
    }

    public void abandon(PieceColor forfeitingPlayer) {
        if (status == GameStatus.IN_PROGRESS) {
            status = GameStatus.ABANDONED;
            winner = forfeitingPlayer.opposite();
            endReason = GameEndReason.FORFEIT;
        }
    }

    public void restoreState(PieceColor winner, GameEndReason endReason, int persistedMoveCount) {
        this.winner = winner;
        this.endReason = endReason;
        this.baseMoveCount = Math.max(0, persistedMoveCount);
    }

    public int getMoveCount() {
        return baseMoveCount + moveHistory.size();
    }

    public List<Move> getMoveHistory() {
        return Collections.unmodifiableList(moveHistory);
    }

    public List<Move> getLegalMoves() {
        if (status != GameStatus.IN_PROGRESS) {
            return List.of();
        }
        return rules.getLegalMoves(board, currentTurn);
    }
}
