package com.damaslan.backend.game;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class Board {
    public static final int SIZE = 8;

    private final Piece[][] squares;

    public Board() {
        this.squares = new Piece[SIZE][SIZE];
    }

    public static Board createInitialBoard() {
        Board board = new Board();
        board.setupInitialPosition();
        return board;
    }

    public void setupInitialPosition() {
        clear();
        for (int row = 0; row < SIZE; row++) {
            for (int col = 0; col < SIZE; col++) {
                if (!isDarkSquare(row, col)) {
                    continue;
                }
                if (row < 3) {
                    squares[row][col] = new Piece(PieceColor.BLACK, PieceType.PAWN);
                } else if (row >= 5) {
                    squares[row][col] = new Piece(PieceColor.WHITE, PieceType.PAWN);
                }
            }
        }
    }

    public void clear() {
        for (int row = 0; row < SIZE; row++) {
            for (int col = 0; col < SIZE; col++) {
                squares[row][col] = null;
            }
        }
    }

    public static boolean isDarkSquare(int row, int col) {
        return (row + col) % 2 == 1;
    }

    public Piece getPiece(Position position) {
        validateBounds(position);
        return squares[position.row()][position.col()];
    }

    public void setPiece(Position position, Piece piece) {
        validateBounds(position);
        squares[position.row()][position.col()] = piece;
    }

    public void removePiece(Position position) {
        validateBounds(position);
        squares[position.row()][position.col()] = null;
    }

    public boolean isEmpty(Position position) {
        return getPiece(position) == null;
    }

    public Board copy() {
        Board copy = new Board();
        for (int row = 0; row < SIZE; row++) {
            System.arraycopy(this.squares[row], 0, copy.squares[row], 0, SIZE);
        }
        return copy;
    }

    private void validateBounds(Position position) {
        if (position == null || !position.isValid()) {
            throw new IllegalArgumentException("Invalid board position: " + position);
        }
    }
}
