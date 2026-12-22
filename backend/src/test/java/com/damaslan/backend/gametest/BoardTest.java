package com.damaslan.backend.gametest;

import com.damaslan.backend.game.*;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

import static org.junit.jupiter.api.Assertions.assertThrows;

public class BoardTest {
    @Test
    void shouldSetupInitialBoardWithTwelvePiecesPerColor() {
        Board board = Board.createInitialBoard();

        int whiteCount = 0;
        int blackCount = 0;

        for (int row = 0; row < Board.SIZE; row++) {
            for (int col = 0; col < Board.SIZE; col++) {
                Position pos = new Position(row, col);
                Piece piece = board.getPiece(pos);

                if (piece == null) {
                    continue;
                }

                assertTrue(Board.isDarkSquare(row, col), "Pieces must start only on dark squares");
                assertEquals(PieceType.PAWN, piece.getType(), "All initial pieces must be MAN");

                if (piece.getColor() == PieceColor.WHITE) {
                    assertTrue(row >= 5 && row <= 7);
                    whiteCount++;
                } else {
                    assertTrue(row >= 0 && row <= 2);
                    blackCount++;
                }
            }
        }

        assertEquals(12, whiteCount);
        assertEquals(12, blackCount);
    }

    @Test
    void shouldKeepMiddleRowsEmptyAtStart() {
        Board board = Board.createInitialBoard();

        for (int row = 3; row <= 4; row++) {
            for (int col = 0; col < Board.SIZE; col++) {
                assertTrue(board.isEmpty(new Position(row, col)));
            }
        }
    }

    @Test
    void shouldThrowExceptionForOutOfBoundsPosition() {
        Board board = new Board();

        assertThrows(IllegalArgumentException.class, () -> board.getPiece(new Position(-1, 0)));
        assertThrows(IllegalArgumentException.class, () -> board.getPiece(new Position(0, 8)));
        assertThrows(IllegalArgumentException.class, () -> board.setPiece(new Position(8, 0), new Piece(PieceColor.WHITE, PieceType.PAWN)));
    }

    @Test
    void shouldCreateIndependentBoardCopy() {
        Board original = Board.createInitialBoard();
        Board copy = original.copy();

        Position from = new Position(5, 0);
        copy.removePiece(from);

        assertFalse(original.isEmpty(from));
        assertTrue(copy.isEmpty(from));
    }
}
