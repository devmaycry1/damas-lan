package com.damaslan.backend.dto;

import jakarta.validation.constraints.Size;

public record JoinRoomRequest(
        @Size(max = 20, message = "Nickname must have at most 20 characters")
        String nickname
) {
}
