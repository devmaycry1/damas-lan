package com.damaslan.backend.dto;

import com.damaslan.backend.game.*;

import java.util.List;

public record GameResponse(
        PieceDto[][] board,
        PieceColor currentTurn,
        GameStatus status,
        PieceColor winner,
        GameEndReason endReason,
        List<MoveDto> legalMoves,
        int moveCount
) {
    public static GameResponse from(Game game) {
        Board domainBoard = game.getBoard();
        PieceDto[][] boardDto = new PieceDto[Board.SIZE][Board.SIZE];

        for (int row = 0; row < Board.SIZE; row++) {
            for (int col = 0; col < Board.SIZE; col++) {
                boardDto[row][col] = PieceDto.from(domainBoard.getPiece(new Position(row, col)));
            }
        }

        List<MoveDto> legalMoves = game.getLegalMoves().stream()
                .map(MoveDto::from)
                .toList();

        return new GameResponse(
                boardDto,
                game.getCurrentTurn(),
                game.getStatus(),
                game.getWinner(),
                game.getEndReason(),
                legalMoves,
                game.getMoveCount()
        );
    }
}
