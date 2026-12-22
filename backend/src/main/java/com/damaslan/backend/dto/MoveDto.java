package com.damaslan.backend.dto;

import com.damaslan.backend.game.Move;

import java.util.List;

public record MoveDto(
        PositionDto from,
        PositionDto to,
        List<PositionDto> path,
        List<PositionDto> capturedPositions
) {
    public static MoveDto from(Move move) {
        return new MoveDto(
                PositionDto.from(move.getFrom()),
                PositionDto.from(move.getTo()),
                move.getPath().stream().map(PositionDto::from).toList(),
                move.getCapturedPositions().stream().map(PositionDto::from).toList()
        );
    }
}
