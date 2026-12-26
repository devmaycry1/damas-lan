package com.damaslan.backend.service;

import com.damaslan.backend.dto.RoomMoveRequest;
import com.damaslan.backend.dto.RoomResponse;
import com.damaslan.backend.game.*;
import com.damaslan.backend.model.MoveHistoryModel;
import com.damaslan.backend.model.Room;
import com.damaslan.backend.model.RoomModel;
import com.damaslan.backend.repository.MoveHistoryRepository;
import com.damaslan.backend.repository.RoomRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Consumer;

@Service
public class RoomService {
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;
    private static final Duration INACTIVE_ROOM_TTL = Duration.ofHours(2);

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();
    private final Map<String, Instant> lastActivity = new ConcurrentHashMap<>();

    private final RoomRepository roomRepository;
    private final MoveHistoryRepository moveHistoryRepository;
    private final BoardJsonConverter boardJsonConverter;
    private final RoomPersistenceService roomPersistenceService;

    public RoomService(
            RoomRepository roomRepository,
            MoveHistoryRepository moveHistoryRepository,
            BoardJsonConverter boardJsonConverter,
            RoomPersistenceService roomPersistenceService
    ) {
        this.roomRepository = roomRepository;
        this.moveHistoryRepository = moveHistoryRepository;
        this.boardJsonConverter = boardJsonConverter;
        this.roomPersistenceService = roomPersistenceService;
    }

    @Scheduled(fixedDelay = 900_000L)
    public void cleanupInactiveRooms() {
        Instant cutoff = Instant.now().minus(INACTIVE_ROOM_TTL);
        lastActivity.entrySet().removeIf(entry -> {
            if (entry.getValue().isBefore(cutoff)) {
                rooms.remove(entry.getKey());
                return true;
            }
            return false;
        });
    }

    public RoomResponse leaveRoom(String rawCode, String playerToken) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            PieceColor leavingColor = room.getColorForToken(playerToken)
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            if (room.getGame().getStatus() == GameStatus.WAITING) {
                String code = room.getRoomCode();
                rooms.remove(code, room);
                lastActivity.remove(code);
                roomRepository.deleteById(code);
                return RoomResponse.publicState(room);
            }

            if (room.getGame().getStatus() == GameStatus.IN_PROGRESS) {
                room.getGame().forfeit(leavingColor);
                persistAsync(room, null, null);
            }

            touch(room.getRoomCode());
            return RoomResponse.publicState(room);
        }
    }

    public RoomResponse offerDraw(String rawCode, String playerToken) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            PieceColor playerColor = room.getColorForToken(playerToken)
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            room.getGame().offerDraw(playerColor);
            touch(room.getRoomCode());
            return RoomResponse.publicState(room);
        }
    }

    public RoomResponse acceptDraw(String rawCode, String playerToken) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            PieceColor playerColor = room.getColorForToken(playerToken)
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            room.getGame().acceptDraw(playerColor);
            persistAsync(room, null, null);
            touch(room.getRoomCode());
            return RoomResponse.publicState(room);
        }
    }

    public RoomResponse declineDraw(String rawCode, String playerToken) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            PieceColor playerColor = room.getColorForToken(playerToken)
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            room.getGame().declineDraw(playerColor);
            touch(room.getRoomCode());
            return RoomResponse.publicState(room);
        }
    }

    public RoomResponse createRoom(String nickname) {
        String roomCode = generateUniqueCode();
        String playerToken = UUID.randomUUID().toString();
        String safeName = normalizeNickname(nickname, "Jogador 1");

        Room room = new Room(roomCode, playerToken, safeName);
        roomPersistenceService.persistInitial(createSnapshot(room, null, null));
        rooms.put(roomCode, room);
        touch(roomCode);

        return RoomResponse.forPlayer(room, PieceColor.WHITE, playerToken);
    }

    public RoomResponse joinRoom(String rawCode, String nickname) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            if (room.isFull()) {
                throw new IllegalStateException("Esta sala já está cheia.");
            }
            String playerToken = UUID.randomUUID().toString();
            String safeName = normalizeNickname(nickname, "Jogador 2");
            room.joinAsBlack(playerToken, safeName);
            persistAsync(room, null, null);
            touch(room.getRoomCode());

            return RoomResponse.forPlayer(room, PieceColor.BLACK, playerToken);
        }
    }

    public RoomResponse getRoomState(String rawCode) {
        Room room = getRoomOrThrow(rawCode);
        synchronized (room) {
            touch(room.getRoomCode());
            return RoomResponse.publicState(room);
        }
    }

    public void applyMove(
            String rawCode,
            RoomMoveRequest request,
            Consumer<RoomResponse> broadcast
    ) {
        String code = normalizeCode(rawCode);
        Room room = rooms.get(code);
        if (room == null) {
            room = rooms.computeIfAbsent(code, this::loadRoomFromDatabase);
        }
        synchronized (room) {
            PieceColor playerColor = room.getColorForToken(request.playerToken())
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            if (room.getGame().getCurrentTurn() != playerColor) {
                throw new IllegalStateException("Aguarde a sua vez de jogar.");
            }

            Move move = room.getGame().applyMove(request.from().toPosition(), request.to().toPosition());
            touch(room.getRoomCode());

            RoomResponse response = RoomResponse.publicState(room);
            broadcast.accept(response);

            persistAsync(room, playerColor, move);
        }
    }

    public List<MoveHistoryModel> getMoveHistory(String rawCode) {
        String code = normalizeCode(rawCode);
        getRoomOrThrow(code);
        return moveHistoryRepository.findByRoomCodeOrderByPlayedAtAsc(code);
    }

    private Room getRoomOrThrow(String rawCode) {
        String code = normalizeCode(rawCode);
        Room room = rooms.computeIfAbsent(code, this::loadRoomFromDatabase);
        touch(code);
        return room;
    }

    private void touch(String roomCode) {
        lastActivity.put(roomCode, Instant.now());
    }

    private Room loadRoomFromDatabase(String code) {
        RoomModel entity = roomRepository.findById(code)
                .orElseThrow(() -> new IllegalArgumentException("Sala não encontrada: " + code));

        return rebuildRoom(entity);
    }

    private Room rebuildRoom(RoomModel entity) {
        Board board = boardJsonConverter.fromJson(entity.getBoardJson());
        Game game = new Game(board, entity.getCurrentTurn(), entity.getStatus());
        int persistedMoveCount = (int) moveHistoryRepository.countByRoomCode(entity.getRoomCode());
        game.restoreState(entity.getWinner(), entity.getEndReason(), persistedMoveCount);
        Room room = new Room(entity.getRoomCode(), entity.getWhitePlayerToken(), entity.getWhiteNickname(), game);
        if (entity.getBlackPlayerToken() != null) {
            room.restoreBlackPlayer(entity.getBlackPlayerToken(), entity.getBlackNickname());
        }
        return room;
    }

    private void persistAsync(Room room, PieceColor playerColor, Move move) {
        queuePersistence(room, createSnapshot(room, playerColor, move));
    }

    private void queuePersistence(Room room, RoomPersistenceService.RoomSnapshot snapshot) {
        CompletableFuture<Void> persistence = roomPersistenceService.persistAsync(snapshot);
        if (snapshot.status() == GameStatus.FINISHED) {
            persistence.thenRun(() -> {
                rooms.remove(snapshot.roomCode(), room);
                lastActivity.remove(snapshot.roomCode());
            });
        }
    }

    private RoomPersistenceService.RoomSnapshot createSnapshot(
            Room room,
            PieceColor playerColor,
            Move move
    ) {
        Game game = room.getGame();
        RoomPersistenceService.MoveSnapshot moveSnapshot = move == null
                ? null
                : new RoomPersistenceService.MoveSnapshot(
                playerColor,
                move.getFrom().row(),
                move.getFrom().col(),
                move.getTo().row(),
                move.getTo().col(),
                move.getCapturedPositions().size()
        );

        return new RoomPersistenceService.RoomSnapshot(
                room.getRoomCode(),
                room.getWhitePlayerToken(),
                room.getWhiteNickname(),
                room.getBlackPlayerToken(),
                room.getBlackNickname(),
                game.getCurrentTurn(),
                game.getStatus(),
                game.getWinner(),
                game.getEndReason(),
                game.getBoard().copy(),
                game.getMoveCount(),
                moveSnapshot
        );
    }

    private String generateUniqueCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(CODE_LENGTH);
            for (int i = 0; i < CODE_LENGTH; i++) {
                sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (rooms.containsKey(code) || roomRepository.existsById(code));
        return code;
    }

    private String normalizeCode(String rawCode) {
        return rawCode == null ? "" : rawCode.trim().toUpperCase();
    }

    private String normalizeNickname(String nickname, String fallback) {
        if (nickname == null || nickname.isBlank()) {
            return fallback;
        }
        return nickname.trim();
    }
}
