package com.damaslan.backend.service;

import com.damaslan.backend.game.Board;
import com.damaslan.backend.game.Piece;
import com.damaslan.backend.game.PieceColor;
import com.damaslan.backend.game.PieceType;
import com.damaslan.backend.game.Position;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

@Component
public class BoardJsonConverter {
    private final ObjectMapper objectMapper = new ObjectMapper();

    public String toJson(Board board) {
        String[][] grid = new String[Board.SIZE][Board.SIZE];
        for (int row = 0; row < Board.SIZE; row++) {
            for (int col = 0; col < Board.SIZE; col++) {
                Piece piece = board.getPiece(new Position(row, col));
                if (piece != null) {
                    grid[row][col] = piece.getColor().name() + "_" + piece.getType().name();
                }
            }
        }
        try {
            return objectMapper.writeValueAsString(grid);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Erro ao serializar o tabuleiro.", ex);
        }
    }

    public Board fromJson(String json) {
        try {
            String[][] grid = objectMapper.readValue(json, String[][].class);
            Board board = new Board();
            for (int row = 0; row < Board.SIZE; row++) {
                for (int col = 0; col < Board.SIZE; col++) {
                    String cell = grid[row][col];
                    if (cell != null && !cell.isBlank()) {
                        String[] parts = cell.split("_");
                        PieceColor color = PieceColor.valueOf(parts[0]);
                        PieceType type = PieceType.valueOf(parts[1]);
                        board.setPiece(new Position(row, col), new Piece(color, type));
                    }
                }
            }
            return board;
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Erro ao desserializar o tabuleiro.", ex);
        }
    }
}
