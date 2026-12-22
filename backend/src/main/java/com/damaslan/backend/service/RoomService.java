package com.damaslan.backend.service;

import com.damaslan.backend.dto.RoomMoveRequest;
import com.damaslan.backend.dto.RoomResponse;
import com.damaslan.backend.game.*;
import com.damaslan.backend.model.MoveHistoryModel;
import com.damaslan.backend.model.Room;
import com.damaslan.backend.model.RoomModel;
import com.damaslan.backend.repository.MoveHistoryRepository;
import com.damaslan.backend.repository.RoomRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RoomService {
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Room> rooms = new ConcurrentHashMap<>();

    private final RoomRepository roomRepository;
    private final MoveHistoryRepository moveHistoryRepository;
    private final BoardJsonConverter boardJsonConverter;

    public RoomService(
            RoomRepository roomRepository,
            MoveHistoryRepository moveHistoryRepository,
            BoardJsonConverter boardJsonConverter
    ) {
        this.roomRepository = roomRepository;
        this.moveHistoryRepository = moveHistoryRepository;
        this.boardJsonConverter = boardJsonConverter;
    }

    @Transactional
    public RoomResponse leaveRoom(String rawCode, String playerToken) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            PieceColor leavingColor = room.getColorForToken(playerToken)
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            if (room.getGame().getStatus() == GameStatus.IN_PROGRESS) {
                room.getGame().forfeit(leavingColor);
                saveRoomEntity(room);
            }

            return RoomResponse.publicState(room);
        }
    }

    @Transactional
    public RoomResponse createRoom(String nickname) {
        String roomCode = generateUniqueCode();
        String playerToken = UUID.randomUUID().toString();
        String safeName = normalizeNickname(nickname, "Jogador 1");

        Room room = new Room(roomCode, playerToken, safeName);
        rooms.put(roomCode, room);
        saveRoomEntity(room);

        return RoomResponse.forPlayer(room, PieceColor.WHITE, playerToken);
    }

    @Transactional
    public RoomResponse joinRoom(String rawCode, String nickname) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            if (room.isFull()) {
                throw new IllegalStateException("Esta sala já está cheia.");
            }
            String playerToken = UUID.randomUUID().toString();
            String safeName = normalizeNickname(nickname, "Jogador 2");
            room.joinAsBlack(playerToken, safeName);
            saveRoomEntity(room);

            return RoomResponse.forPlayer(room, PieceColor.BLACK, playerToken);
        }
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoomState(String rawCode) {
        Room room = getRoomOrThrow(rawCode);
        synchronized (room) {
            return RoomResponse.publicState(room);
        }
    }

    @Transactional
    public RoomResponse applyMove(String rawCode, RoomMoveRequest request) {
        Room room = getRoomOrThrow(rawCode);

        synchronized (room) {
            PieceColor playerColor = room.getColorForToken(request.playerToken())
                    .orElseThrow(() -> new IllegalArgumentException("Jogador não autorizado nesta sala."));

            if (room.getGame().getCurrentTurn() != playerColor) {
                throw new IllegalStateException("Aguarde a sua vez de jogar.");
            }

            Move move = room.getGame().applyMove(request.from().toPosition(), request.to().toPosition());

            saveRoomEntity(room);
            saveMoveHistory(room.getRoomCode(), playerColor, move);

            return RoomResponse.publicState(room);
        }
    }

    @Transactional(readOnly = true)
    public List<MoveHistoryModel> getMoveHistory(String rawCode) {
        String code = normalizeCode(rawCode);
        getRoomOrThrow(code);
        return moveHistoryRepository.findByRoomCodeOrderByPlayedAtAsc(code);
    }

    private Room getRoomOrThrow(String rawCode) {
        String code = normalizeCode(rawCode);
        Room cached = rooms.get(code);
        if (cached != null) {
            return cached;
        }

        RoomModel entity = roomRepository.findById(code)
                .orElseThrow(() -> new IllegalArgumentException("Sala não encontrada: " + code));

        Room loaded = rebuildRoom(entity);
        rooms.put(code, loaded);
        return loaded;
    }

    private Room rebuildRoom(RoomModel entity) {
        Board board = boardJsonConverter.fromJson(entity.getBoardJson());
        Game game = new Game(board, entity.getCurrentTurn(), entity.getStatus());
        Room room = new Room(entity.getRoomCode(), entity.getWhitePlayerToken(), entity.getWhiteNickname(), game);
        if (entity.getBlackPlayerToken() != null) {
            room.restoreBlackPlayer(entity.getBlackPlayerToken(), entity.getBlackNickname());
        }
        return room;
    }

    private void saveRoomEntity(Room room) {
        RoomModel entity = roomRepository.findById(room.getRoomCode())
                .orElseGet(RoomModel::new);

        entity.setRoomCode(room.getRoomCode());
        entity.setWhitePlayerToken(room.getWhitePlayerToken());
        entity.setWhiteNickname(room.getWhiteNickname());
        entity.setBlackPlayerToken(room.getBlackPlayerToken());
        entity.setBlackNickname(room.getBlackNickname());
        entity.setCurrentTurn(room.getGame().getCurrentTurn());
        entity.setStatus(room.getGame().getStatus());
        entity.setWinner(room.getGame().getWinner());
        entity.setBoardJson(boardJsonConverter.toJson(room.getGame().getBoard()));

        roomRepository.save(entity);
    }

    private void saveMoveHistory(String roomCode, PieceColor playerColor, Move move) {
        MoveHistoryModel history = new MoveHistoryModel();
        history.setRoomCode(roomCode);
        history.setPlayerColor(playerColor);
        history.setFromRow(move.getFrom().row());
        history.setFromCol(move.getFrom().col());
        history.setToRow(move.getTo().row());
        history.setToCol(move.getTo().col());
        history.setCapturesCount(move.getCapturedPositions().size());
        moveHistoryRepository.save(history);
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
