package com.damaslan.backend.websocket;

import com.damaslan.backend.dto.RoomMoveRequest;
import com.damaslan.backend.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.support.MethodArgumentNotValidException;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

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
            @Valid @Payload RoomMoveRequest request,
            Principal principal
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
            if (principal != null) {
                messagingTemplate.convertAndSendToUser(
                        principal.getName(),
                        "/queue/errors",
                        Map.of("error", ex.getMessage())
                );
            }
        }
    }

    @MessageExceptionHandler(MethodArgumentNotValidException.class)
    @SendToUser("/queue/errors")
    public Map<String, String> handleValidationException(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult() != null && ex.getBindingResult().hasFieldErrors()
                ? ex.getBindingResult().getFieldErrors().get(0).getDefaultMessage()
                : "Dados da jogada inválidos.";
        return Map.of("error", message != null ? message : "Dados da jogada inválidos.");
    }

    @MessageExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    @SendToUser("/queue/errors")
    public Map<String, String> handleBusinessException(RuntimeException ex) {
        return Map.of("error", ex.getMessage() != null ? ex.getMessage() : "Jogada inválida.");
    }
}