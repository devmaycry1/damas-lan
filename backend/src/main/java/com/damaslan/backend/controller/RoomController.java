package com.damaslan.backend.controller;

import com.damaslan.backend.dto.CreateRoomRequest;
import com.damaslan.backend.dto.JoinRoomRequest;
import com.damaslan.backend.dto.RoomResponse;
import com.damaslan.backend.model.MoveHistoryModel;
import com.damaslan.backend.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {
    private final RoomService roomService;
    private final SimpMessagingTemplate messagingTemplate;

    public RoomController(RoomService roomService, SimpMessagingTemplate messagingTemplate) {
        this.roomService = roomService;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping("/{roomCode}/history")
    public List<MoveHistoryModel> getHistory(@PathVariable String roomCode) {
        return roomService.getMoveHistory(roomCode);
    }

    @PostMapping("/{roomCode}/leave")
    public RoomResponse leaveRoom(
            @PathVariable String roomCode,
            @RequestBody Map<String, String> body
    ) {
        String playerToken = body.get("playerToken");
        RoomResponse updatedRoom = roomService.leaveRoom(roomCode, playerToken);

        messagingTemplate.convertAndSend("/topic/room/" + updatedRoom.roomCode(), updatedRoom);
        return updatedRoom;
    }

    @PostMapping("/{roomCode}/draw/offer")
    public RoomResponse offerDraw(
            @PathVariable String roomCode,
            @RequestBody Map<String, String> body
    ) {
        String playerToken = body.get("playerToken");
        RoomResponse updatedRoom = roomService.offerDraw(roomCode, playerToken);
        messagingTemplate.convertAndSend("/topic/room/" + updatedRoom.roomCode(), updatedRoom);
        return updatedRoom;
    }

    @PostMapping("/{roomCode}/draw/accept")
    public RoomResponse acceptDraw(
            @PathVariable String roomCode,
            @RequestBody Map<String, String> body
    ) {
        String playerToken = body.get("playerToken");
        RoomResponse updatedRoom = roomService.acceptDraw(roomCode, playerToken);
        messagingTemplate.convertAndSend("/topic/room/" + updatedRoom.roomCode(), updatedRoom);
        return updatedRoom;
    }

    @PostMapping("/{roomCode}/draw/decline")
    public RoomResponse declineDraw(
            @PathVariable String roomCode,
            @RequestBody Map<String, String> body
    ) {
        String playerToken = body.get("playerToken");
        RoomResponse updatedRoom = roomService.declineDraw(roomCode, playerToken);
        messagingTemplate.convertAndSend("/topic/room/" + updatedRoom.roomCode(), updatedRoom);
        return updatedRoom;
    }

    @PostMapping
    public RoomResponse createRoom(@Valid @RequestBody(required = false) CreateRoomRequest request) {
        String nickname = request != null ? request.nickname() : null;
        return roomService.createRoom(nickname);
    }

    @PostMapping("/{roomCode}/join")
    public RoomResponse joinRoom(
            @PathVariable String roomCode,
            @Valid @RequestBody(required = false) JoinRoomRequest request
    ) {
        String nickname = request != null ? request.nickname() : null;
        RoomResponse response = roomService.joinRoom(roomCode, nickname);

        RoomResponse publicState = roomService.getRoomState(response.roomCode());
        messagingTemplate.convertAndSend("/topic/room/" + response.roomCode(), publicState);

        return response;
    }

    @GetMapping("/{roomCode}")
    public RoomResponse getRoom(@PathVariable String roomCode) {
        return roomService.getRoomState(roomCode);
    }
}
