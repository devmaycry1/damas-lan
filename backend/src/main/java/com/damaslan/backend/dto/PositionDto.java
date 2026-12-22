package com.damaslan.backend.dto;

import com.damaslan.backend.game.Position;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record PositionDto(
        @Min(value = 0, message = "Row must be between 0 and 7")
        @Max(value = 7, message = "Row must be between 0 and 7")
        int row,

        @Min(value = 0, message = "Col must be between 0 and 7")
        @Max(value = 7, message = "Col must be between 0 and 7")
        int col
) {
    public Position toPosition() {
        return new Position(row, col);
    }

    public static PositionDto from(Position position) {
        return new PositionDto(position.row(), position.col());
    }
}
