package com.damaslan.backend.game;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class GameRules {

    private static final int[][] ALL_DIAGONALS = {
            {-1, -1}, {-1, 1}, {1, -1}, {1, 1}
    };

    public List<Move> getLegalMoves(Board board, PieceColor playerColor) {
        List<Move> allCaptures = new ArrayList<>();
        List<Move> allSimpleMoves = new ArrayList<>();

        for (int row = 0; row < Board.SIZE; row++) {
            for (int col = 0; col < Board.SIZE; col++) {
                Position pos = new Position(row, col);
                Piece piece = board.getPiece(pos);

                if (piece == null || piece.getColor() != playerColor) {
                    continue;
                }

                List<Move> pieceCaptures = getCapturesForPiece(board, pos, piece);
                if (!pieceCaptures.isEmpty()) {
                    allCaptures.addAll(pieceCaptures);
                } else {
                    allSimpleMoves.addAll(getSimpleMovesForPiece(board, pos, piece));
                }
            }
        }

        // Captura obrigatória e Lei da Maioria: se houver capturas,
        // apenas as sequências com o maior número de peças capturadas são válidas.
        if (!allCaptures.isEmpty()) {
            int maxCaptures = allCaptures.stream()
                    .mapToInt(Move::captureCount)
                    .max()
                    .orElse(0);

            return allCaptures.stream()
                    .filter(move -> move.captureCount() == maxCaptures)
                    .toList();
        }

        return allSimpleMoves;
    }

    public List<Move> getLegalMovesForPiece(Board board, Position from) {
        Piece piece = board.getPiece(from);
        if (piece == null) {
            return List.of();
        }

        return getLegalMoves(board, piece.getColor()).stream()
                .filter(move -> move.getFrom().equals(from))
                .toList();
    }

    public boolean hasAnyLegalMove(Board board, PieceColor playerColor) {
        return !getLegalMoves(board, playerColor).isEmpty();
    }

    public boolean shouldPromote(Piece piece, Position destination) {
        if (piece.isQueen()) {
            return false;
        }
        if (piece.getColor() == PieceColor.WHITE) {
            return destination.row() == 0;
        }
        return destination.row() == Board.SIZE - 1;
    }

    private List<Move> getSimpleMovesForPiece(Board board, Position from, Piece piece) {
        List<Move> moves = new ArrayList<>();

        if (piece.isQueen()) {
            for (int[] dir : ALL_DIAGONALS) {
                int r = from.row() + dir[0];
                int c = from.col() + dir[1];
                while (isInside(r, c)) {
                    Position target = new Position(r, c);
                    if (!board.isEmpty(target)) {
                        break;
                    }
                    moves.add(Move.simple(from, target));
                    r += dir[0];
                    c += dir[1];
                }
            }
        } else {
            int forwardRow = piece.getColor() == PieceColor.WHITE ? -1 : 1;
            int[] cols = {-1, 1};
            for (int dc : cols) {
                int r = from.row() + forwardRow;
                int c = from.col() + dc;
                if (isInside(r, c)) {
                    Position target = new Position(r, c);
                    if (board.isEmpty(target)) {
                        moves.add(Move.simple(from, target));
                    }
                }
            }
        }

        return moves;
    }

    private List<Move> getCapturesForPiece(Board board, Position from, Piece piece) {
        // Cria uma cópia sem a peça na casa de origem para simular o trajeto.
        // As peças capturadas permanecem na cópia (rastreadas em alreadyCaptured)
        // para não serem capturadas duas vezes nem liberarem passagem no mesmo turno.
        Board simulation = board.copy();
        simulation.removePiece(from);

        List<Move> results = new ArrayList<>();
        List<Position> path = new ArrayList<>();
        path.add(from);

        findCaptureSequences(
                simulation,
                from,
                from,
                piece,
                path,
                new ArrayList<>(),
                new HashSet<>(),
                results
        );

        return results;
    }

    private void findCaptureSequences(
            Board board,
            Position origin,
            Position current,
            Piece piece,
            List<Position> path,
            List<Position> capturedList,
            Set<Position> capturedSet,
            List<Move> results
    ) {
        boolean foundFurtherCapture = false;

        if (piece.isQueen()) {
            for (int[] dir : ALL_DIAGONALS) {
                int r = current.row() + dir[0];
                int c = current.col() + dir[1];
                Position enemyPos = null;

                while (isInside(r, c)) {
                    Position pos = new Position(r, c);
                    Piece target = board.getPiece(pos);

                    if (target != null) {
                        if (target.getColor() == piece.getColor() || capturedSet.contains(pos)) {
                            break;
                        }
                        enemyPos = pos;
                        break;
                    }
                    r += dir[0];
                    c += dir[1];
                }

                if (enemyPos == null) {
                    continue;
                }

                int landRow = enemyPos.row() + dir[0];
                int landCol = enemyPos.col() + dir[1];

                while (isInside(landRow, landCol)) {
                    Position landPos = new Position(landRow, landCol);
                    if (!board.isEmpty(landPos)) {
                        break;
                    }

                    foundFurtherCapture = true;
                    path.add(landPos);
                    capturedList.add(enemyPos);
                    capturedSet.add(enemyPos);

                    findCaptureSequences(board, origin, landPos, piece, path, capturedList, capturedSet, results);

                    capturedSet.remove(enemyPos);
                    capturedList.remove(capturedList.size() - 1);
                    path.remove(path.size() - 1);

                    landRow += dir[0];
                    landCol += dir[1];
                }
            }
        } else {
            for (int[] dir : ALL_DIAGONALS) {
                int enemyRow = current.row() + dir[0];
                int enemyCol = current.col() + dir[1];
                int landRow = current.row() + (2 * dir[0]);
                int landCol = current.col() + (2 * dir[1]);

                if (!isInside(landRow, landCol)) {
                    continue;
                }

                Position enemyPos = new Position(enemyRow, enemyCol);
                Position landPos = new Position(landRow, landCol);
                Piece target = board.getPiece(enemyPos);

                if (target != null
                        && target.getColor() != piece.getColor()
                        && !capturedSet.contains(enemyPos)
                        && board.isEmpty(landPos)) {

                    foundFurtherCapture = true;
                    path.add(landPos);
                    capturedList.add(enemyPos);
                    capturedSet.add(enemyPos);

                    findCaptureSequences(board, origin, landPos, piece, path, capturedList, capturedSet, results);

                    capturedSet.remove(enemyPos);
                    capturedList.remove(capturedList.size() - 1);
                    path.remove(path.size() - 1);
                }
            }
        }

        // Só registra a sequência quando não há mais capturas possíveis (sequência completa).
        if (!foundFurtherCapture && !capturedList.isEmpty()) {
            results.add(new Move(origin, current, new ArrayList<>(path), new ArrayList<>(capturedList)));
        }
    }

    private boolean isInside(int row, int col) {
        return row >= 0 && row < Board.SIZE && col >= 0 && col < Board.SIZE;
    }
}
