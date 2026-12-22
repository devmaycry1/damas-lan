package com.damaslan.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RoomMoveRequest(
        @NotBlank(message = "Player token is required")
        String playerToken,

        @NotNull(message = "Origin position is required")
        @Valid
        PositionDto from,

        @NotNull(message = "Destination position is required")
        @Valid
        PositionDto to
) {
}
