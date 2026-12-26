package com.damaslan.backend.game;

import lombok.Getter;
import lombok.Setter;

import java.util.*;

@Getter
@Setter
public class Game {
    private static final int DRAW_QUEEN_ONLY_PLIES_LIMIT = 40;
    private static final int DRAW_REPETITION_LIMIT = 3;

    private final Board board;
    private final GameRules rules;
    private final MoveValidator validator;
    private final List<Move> moveHistory;
    private final Map<String, Integer> positionCounts;

    private PieceColor currentTurn;
    private GameStatus status;
    private PieceColor winner;
    private GameEndReason endReason;
    private int baseMoveCount;
    private PieceColor drawOfferedBy;
    private int queenOnlyPliesWithoutCapture;

    public Game() {
        this(Board.createInitialBoard(), PieceColor.WHITE, GameStatus.IN_PROGRESS);
    }

    public Game(Board board, PieceColor startingTurn, GameStatus initialStatus) {
        this.board = board;
        this.rules = new GameRules();
        this.validator = new MoveValidator(rules);
        this.moveHistory = new ArrayList<>();
        this.positionCounts = new HashMap<>();
        this.currentTurn = startingTurn;
        this.status = initialStatus;
        this.winner = null;
        this.endReason = null;
        this.baseMoveCount = 0;
        this.drawOfferedBy = null;
        this.queenOnlyPliesWithoutCapture = 0;

        if (initialStatus == GameStatus.IN_PROGRESS) {
            recordCurrentPosition();
        }
    }

    public void forfeit(PieceColor loser) {
        if (status != GameStatus.IN_PROGRESS) {
            return;
        }
        this.status = GameStatus.FINISHED;
        this.winner = (loser == PieceColor.WHITE) ? PieceColor.BLACK : PieceColor.WHITE;
        this.endReason = GameEndReason.FORFEIT;
        this.drawOfferedBy = null;
    }

    public void offerDraw(PieceColor offeringPlayer) {
        if (status != GameStatus.IN_PROGRESS) {
            throw new IllegalStateException("Só é possível pedir empate durante uma partida em andamento.");
        }
        if (drawOfferedBy == offeringPlayer) {
            throw new IllegalStateException("Você já enviou um pedido de empate.");
        }
        this.drawOfferedBy = offeringPlayer;
    }

    public void acceptDraw(PieceColor acceptingPlayer) {
        if (status != GameStatus.IN_PROGRESS) {
            throw new IllegalStateException("A partida não está em andamento.");
        }
        if (drawOfferedBy == null || drawOfferedBy == acceptingPlayer) {
            throw new IllegalStateException("Não há pedido de empate pendente para aceitar.");
        }
        this.status = GameStatus.FINISHED;
        this.winner = null;
        this.endReason = GameEndReason.DRAW_AGREEMENT;
        this.drawOfferedBy = null;
    }

    public void declineDraw(PieceColor decliningPlayer) {
        if (status != GameStatus.IN_PROGRESS) {
            return;
        }
        if (drawOfferedBy != null && drawOfferedBy != decliningPlayer) {
            this.drawOfferedBy = null;
        }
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
        boolean isQueenMove = piece.getType() == PieceType.QUEEN;
        boolean isCapture = move.isCapture();

        board.removePiece(move.getFrom());

        for (Position capturedPos : move.getCapturedPositions()) {
            board.removePiece(capturedPos);
        }

        Piece finalPiece = rules.shouldPromote(piece, move.getTo()) ? piece.promote() : piece;
        board.setPiece(move.getTo(), finalPiece);

        moveHistory.add(move);
        this.drawOfferedBy = null;

        if (!isQueenMove || isCapture) {
            this.queenOnlyPliesWithoutCapture = 0;
        } else {
            this.queenOnlyPliesWithoutCapture += 1;
        }

        PieceColor nextTurn = currentTurn.opposite();
        if (!rules.hasAnyLegalMove(board, nextTurn)) {
            status = GameStatus.FINISHED;
            winner = currentTurn;
            endReason = GameEndReason.NO_MOVES;
            return move;
        }

        currentTurn = nextTurn;
        int repetitions = recordCurrentPosition();

        if (repetitions >= DRAW_REPETITION_LIMIT) {
            status = GameStatus.FINISHED;
            winner = null;
            endReason = GameEndReason.DRAW_REPETITION;
        } else if (queenOnlyPliesWithoutCapture >= DRAW_QUEEN_ONLY_PLIES_LIMIT) {
            status = GameStatus.FINISHED;
            winner = null;
            endReason = GameEndReason.DRAW_20_MOVES;
        }

        return move;
    }

    public void start() {
        if (status == GameStatus.WAITING) {
            status = GameStatus.IN_PROGRESS;
            positionCounts.clear();
            recordCurrentPosition();
        }
    }

    public void restoreState(PieceColor winner, GameEndReason endReason, int persistedMoveCount) {
        this.winner = winner;
        this.endReason = endReason;
        this.baseMoveCount = Math.max(0, persistedMoveCount);
        this.drawOfferedBy = null;
        if (status == GameStatus.IN_PROGRESS) {
            positionCounts.clear();
            recordCurrentPosition();
        }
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

    private int recordCurrentPosition() {
        String key = buildPositionKey();
        return positionCounts.merge(key, 1, Integer::sum);
    }

    private String buildPositionKey() {
        StringBuilder sb = new StringBuilder(Board.SIZE * Board.SIZE + 8);
        sb.append(currentTurn.name()).append(':');
        for (int row = 0; row < Board.SIZE; row++) {
            for (int col = 0; col < Board.SIZE; col++) {
                Piece piece = board.getPiece(new Position(row, col));
                if (piece == null) {
                    sb.append('.');
                } else if (piece.getColor() == PieceColor.WHITE) {
                    sb.append(piece.getType() == PieceType.QUEEN ? 'W' : 'w');
                } else {
                    sb.append(piece.getType() == PieceType.QUEEN ? 'B' : 'b');
                }
            }
        }
        return sb.toString();
    }
}
