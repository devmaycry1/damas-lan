package com.damaslan.backend.gametest;

import com.damaslan.backend.game.*;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

public class GameRulesTest {
    private final GameRules rules = new GameRules();
    private final MoveValidator validator = new MoveValidator(rules);

    @Test
    void shouldAllowValidInitialMovesForWhite() {
        Board board = Board.createInitialBoard();
        List<Move> moves = rules.getLegalMoves(board, PieceColor.WHITE);

        assertEquals(7, moves.size());
        assertTrue(validator.isValidMove(board, PieceColor.WHITE, new Position(5, 0), new Position(4, 1)));
        assertFalse(validator.isValidMove(board, PieceColor.WHITE, new Position(5, 0), new Position(6, 1)));
    }

    @Test
    void shouldEnforceMandatoryCapture() {
        Board board = new Board();
        board.setPiece(new Position(4, 3), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(3, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));
        board.setPiece(new Position(5, 0), new Piece(PieceColor.WHITE, PieceType.PAWN));

        List<Move> moves = rules.getLegalMoves(board, PieceColor.WHITE);

        assertEquals(1, moves.size());
        assertTrue(moves.get(0).isCapture());
        assertEquals(new Position(4, 3), moves.get(0).getFrom());
        assertEquals(new Position(2, 5), moves.get(0).getTo());
        assertFalse(validator.isValidMove(board, PieceColor.WHITE, new Position(5, 0), new Position(4, 1)));
    }

    @Test
    void shouldAllowManToCaptureBackward() {
        Board board = new Board();
        board.setPiece(new Position(4, 3), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(5, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));

        assertTrue(validator.isValidMove(board, PieceColor.WHITE, new Position(4, 3), new Position(6, 5)));
    }

    @Test
    void shouldEnforceMajorityCaptureRule() {
        Board board = new Board();
        // Jogada 1: peça em (6,0) captura apenas 1 peça em (5,1) -> (4,2)
        board.setPiece(new Position(6, 0), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(5, 1), new Piece(PieceColor.BLACK, PieceType.PAWN));

        // Jogada 2: peça em (6,5) captura 2 peças em (5,4) e (3,4) -> (2,5)
        board.setPiece(new Position(6, 5), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(5, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));
        board.setPiece(new Position(3, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));

        List<Move> moves = rules.getLegalMoves(board, PieceColor.WHITE);

        assertEquals(1, moves.size());
        assertEquals(2, moves.get(0).captureCount());
        assertEquals(new Position(6, 5), moves.get(0).getFrom());
        assertEquals(new Position(2, 5), moves.get(0).getTo());
    }

    @Test
    void shouldNotPromoteMidCaptureSequence() {
        Board board = new Board();
        // Branca em (2,1) captura (1,2) parando em (0,3) e continua capturando (1,4) parando em (2,5)
        board.setPiece(new Position(2, 1), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(1, 2), new Piece(PieceColor.BLACK, PieceType.PAWN));
        board.setPiece(new Position(1, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));

        List<Move> moves = rules.getLegalMoves(board, PieceColor.WHITE);

        assertEquals(1, moves.size());
        Move move = moves.get(0);
        assertEquals(2, move.captureCount());
        assertEquals(new Position(2, 5), move.getTo());
        assertFalse(rules.shouldPromote(board.getPiece(new Position(2, 1)), move.getTo()));
    }

    @Test
    void shouldAllowKingLongDistanceCapture() {
        Board board = new Board();
        board.setPiece(new Position(7, 0), new Piece(PieceColor.WHITE, PieceType.QUEEN));
        board.setPiece(new Position(4, 3), new Piece(PieceColor.BLACK, PieceType.PAWN));

        // Dama pode parar em (3,4), (2,5), (1,6) ou (0,7)
        List<Move> moves = rules.getLegalMoves(board, PieceColor.WHITE);
        assertEquals(4, moves.size());
        assertTrue(validator.isValidMove(board, PieceColor.WHITE, new Position(7, 0), new Position(0, 7)));
    }
}
