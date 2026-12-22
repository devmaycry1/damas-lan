package com.damaslan.backend.websocket;

import com.damaslan.backend.dto.RoomMoveRequest;
import com.damaslan.backend.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Map;
import java.util.Optional;

@Controller
public class GameWebSocketController {
    private final RoomService roomService;
    private final SimpMessagingTemplate messagingTemplate;

    public GameWebSocketController(RoomService roomService, SimpMessagingTemplate messagingTemplate) {
        this.roomService = roomService;
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/room/{roomCode}/move")
    public void handleMove(
            @DestinationVariable String roomCode,
            @Valid @Payload RoomMoveRequest request
    ) {
        String normalizedCode = roomCode.trim().toUpperCase();
        try {
            roomService.applyMove(
                    normalizedCode,
                    request,
                    updatedRoom -> messagingTemplate.convertAndSend(
                            "/topic/room/" + normalizedCode,
                            updatedRoom
                    )
            );
        } catch (IllegalArgumentException | IllegalStateException ex) {
            messagingTemplate.convertAndSend(
                    "/topic/room/" + normalizedCode + "/errors",
                    Optional.of(Map.of("error", ex.getMessage()))
            );
        }
    }
}