package com.damaslan.backend.service;

import com.damaslan.backend.game.Board;
import com.damaslan.backend.game.GameEndReason;
import com.damaslan.backend.game.GameStatus;
import com.damaslan.backend.game.PieceColor;
import com.damaslan.backend.model.MoveHistoryModel;
import com.damaslan.backend.model.RoomModel;
import com.damaslan.backend.repository.MoveHistoryRepository;
import com.damaslan.backend.repository.RoomRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.concurrent.CompletableFuture;

@Service
public class RoomPersistenceService {
    private static final Logger logger = LoggerFactory.getLogger(RoomPersistenceService.class);

    private final RoomRepository roomRepository;
    private final MoveHistoryRepository moveHistoryRepository;
    private final BoardJsonConverter boardJsonConverter;

    public RoomPersistenceService(
            RoomRepository roomRepository,
            MoveHistoryRepository moveHistoryRepository,
            BoardJsonConverter boardJsonConverter
    ) {
        this.roomRepository = roomRepository;
        this.moveHistoryRepository = moveHistoryRepository;
        this.boardJsonConverter = boardJsonConverter;
    }

    @Transactional
    public void persistInitial(RoomSnapshot snapshot) {
        persist(snapshot);
    }

    @Async("dbWriteExecutor")
    @Transactional
    public CompletableFuture<Void> persistAsync(RoomSnapshot snapshot) {
        try {
            persist(snapshot);
            return CompletableFuture.completedFuture(null);
        } catch (RuntimeException ex) {
            logger.error(
                    "Failed to persist room {} at move count {}",
                    snapshot.roomCode(),
                    snapshot.moveCount(),
                    ex
            );
            throw ex;
        }
    }

    private void persist(RoomSnapshot snapshot) {
        RoomModel room = roomRepository.findById(snapshot.roomCode())
                .orElseGet(RoomModel::new);
        room.setRoomCode(snapshot.roomCode());
        room.setWhitePlayerToken(snapshot.whitePlayerToken());
        room.setWhiteNickname(snapshot.whiteNickname());
        room.setBlackPlayerToken(snapshot.blackPlayerToken());
        room.setBlackNickname(snapshot.blackNickname());
        room.setCurrentTurn(snapshot.currentTurn());
        room.setStatus(snapshot.status());
        room.setWinner(snapshot.winner());
        room.setEndReason(snapshot.endReason());
        room.setBoardJson(boardJsonConverter.toJson(snapshot.board()));
        roomRepository.save(room);

        if (snapshot.move() != null) {
            MoveHistoryModel history = new MoveHistoryModel();
            history.setRoomCode(snapshot.roomCode());
            history.setPlayerColor(snapshot.move().playerColor());
            history.setFromRow(snapshot.move().fromRow());
            history.setFromCol(snapshot.move().fromCol());
            history.setToRow(snapshot.move().toRow());
            history.setToCol(snapshot.move().toCol());
            history.setCapturesCount(snapshot.move().capturesCount());
            moveHistoryRepository.save(history);
        }
    }

    public record RoomSnapshot(
            String roomCode,
            String whitePlayerToken,
            String whiteNickname,
            String blackPlayerToken,
            String blackNickname,
            PieceColor currentTurn,
            GameStatus status,
            PieceColor winner,
            GameEndReason endReason,
            Board board,
            int moveCount,
            MoveSnapshot move
    ) {
    }

    public record MoveSnapshot(
            PieceColor playerColor,
            int fromRow,
            int fromCol,
            int toRow,
            int toCol,
            int capturesCount
    ) {
    }
}
