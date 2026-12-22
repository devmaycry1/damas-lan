package com.damaslan.backend.gametest;

import com.damaslan.backend.game.*;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class GameTest {

    @Test
    void shouldSwitchTurnAfterValidMove() {
        Game game = new Game();

        assertEquals(PieceColor.WHITE, game.getCurrentTurn());
        game.applyMove(new Position(5, 0), new Position(4, 1));

        assertEquals(PieceColor.BLACK, game.getCurrentTurn());
        assertEquals(GameStatus.IN_PROGRESS, game.getStatus());
        assertEquals(1, game.getMoveHistory().size());
        assertTrue(game.getBoard().isEmpty(new Position(5, 0)));
        assertNotNull(game.getBoard().getPiece(new Position(4, 1)));
    }

    @Test
    void shouldRejectMoveOutOfTurn() {
        Game game = new Game();

        assertThrows(IllegalArgumentException.class,
                () -> game.applyMove(new Position(2, 1), new Position(3, 0)));
        assertEquals(PieceColor.WHITE, game.getCurrentTurn());
    }

    @Test
    void shouldRemoveCapturedPiecesAndPromoteAtEndOfTurn() {
        Board board = new Board();
        board.setPiece(new Position(2, 1), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(1, 2), new Piece(PieceColor.BLACK, PieceType.PAWN));
        board.setPiece(new Position(6, 7), new Piece(PieceColor.BLACK, PieceType.PAWN));

        Game game = new Game(board, PieceColor.WHITE, GameStatus.IN_PROGRESS);
        Move move = game.applyMove(new Position(2, 1), new Position(0, 3));

        assertTrue(move.isCapture());
        assertTrue(board.isEmpty(new Position(1, 2)));
        assertEquals(PieceType.QUEEN, board.getPiece(new Position(0, 3)).getType());
        assertEquals(PieceColor.BLACK, game.getCurrentTurn());
    }

    @Test
    void shouldFinishGameWhenOpponentHasNoPiecesLeft() {
        Board board = new Board();
        board.setPiece(new Position(4, 3), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(3, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));

        Game game = new Game(board, PieceColor.WHITE, GameStatus.IN_PROGRESS);
        game.applyMove(new Position(4, 3), new Position(2, 5));

        assertEquals(GameStatus.FINISHED, game.getStatus());
        assertEquals(PieceColor.WHITE, game.getWinner());
        assertThrows(IllegalStateException.class,
                () -> game.applyMove(new Position(2, 5), new Position(1, 4)));
    }

    @Test
    void shouldFinishGameWhenOpponentIsBlocked() {
        Board board = new Board();
        // Preta encurralada em (0,7) sem poder descer
        board.setPiece(new Position(0, 7), new Piece(PieceColor.BLACK, PieceType.PAWN));
        board.setPiece(new Position(1, 6), new Piece(PieceColor.WHITE, PieceType.PAWN));
        // Branca move para (2,5) garantindo bloqueio total de captura e movimento
        board.setPiece(new Position(3, 4), new Piece(PieceColor.WHITE, PieceType.PAWN));

        Game game = new Game(board, PieceColor.WHITE, GameStatus.IN_PROGRESS);
        game.applyMove(new Position(3, 4), new Position(2, 5));

        assertEquals(GameStatus.FINISHED, game.getStatus());
        assertEquals(PieceColor.WHITE, game.getWinner());
    }
}
