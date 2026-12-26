package com.damaslan.backend;

import com.damaslan.backend.dto.PositionDto;
import com.damaslan.backend.dto.RoomMoveRequest;
import com.damaslan.backend.dto.RoomResponse;
import com.damaslan.backend.game.Board;
import com.damaslan.backend.game.GameEndReason;
import com.damaslan.backend.game.GameStatus;
import com.damaslan.backend.game.Piece;
import com.damaslan.backend.game.PieceColor;
import com.damaslan.backend.game.PieceType;
import com.damaslan.backend.game.Position;
import com.damaslan.backend.model.RoomModel;
import com.damaslan.backend.repository.MoveHistoryRepository;
import com.damaslan.backend.repository.RoomRepository;
import com.damaslan.backend.service.BoardJsonConverter;
import com.damaslan.backend.service.RoomPersistenceService;
import com.damaslan.backend.service.RoomService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.BooleanSupplier;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class RoomServiceRebuildTest {

    @Autowired
    private RoomService roomService;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private MoveHistoryRepository moveHistoryRepository;

    @Autowired
    private BoardJsonConverter boardJsonConverter;

    @Autowired
    private RoomPersistenceService roomPersistenceService;

    private RoomService newRestartedService() {
        return new RoomService(
                roomRepository,
                moveHistoryRepository,
                boardJsonConverter,
                roomPersistenceService
        );
    }

    private void awaitCondition(BooleanSupplier condition, Duration timeout, String message) {
        CountDownLatch latch = new CountDownLatch(1);
        AtomicReference<Throwable> error = new AtomicReference<>();
        ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
        try {
            scheduler.scheduleAtFixedRate(() -> {
                try {
                    if (condition.getAsBoolean()) {
                        latch.countDown();
                    }
                } catch (Throwable t) {
                    error.set(t);
                    latch.countDown();
                }
            }, 0, 25, TimeUnit.MILLISECONDS);

            boolean completed = latch.await(timeout.toMillis(), TimeUnit.MILLISECONDS);
            if (error.get() != null) {
                throw new AssertionError(message, error.get());
            }
            assertTrue(completed, message);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            fail("Interrupted while waiting: " + message);
        } finally {
            scheduler.shutdownNow();
        }
    }

    @Test
    void shouldRestoreWinnerMoveCountAndForfeitReasonWhenReloadingFinishedRoom() {
        RoomResponse created = roomService.createRoom("Alice");
        String roomCode = created.roomCode();
        RoomResponse joined = roomService.joinRoom(roomCode, "Bob");

        roomService.applyMove(
                roomCode,
                new RoomMoveRequest(created.playerToken(), new PositionDto(5, 0), new PositionDto(4, 1)),
                ignored -> {
                }
        );
        roomService.leaveRoom(roomCode, joined.playerToken());

        awaitCondition(
                () -> moveHistoryRepository.countByRoomCode(roomCode) == 1
                        && roomRepository.findById(roomCode)
                        .map(r -> r.getStatus() == GameStatus.FINISHED)
                        .orElse(false),
                Duration.ofSeconds(3),
                "Room finished state and move history should be persisted"
        );

        RoomResponse reloaded = newRestartedService().getRoomState(roomCode);

        assertEquals(GameStatus.FINISHED, reloaded.game().status());
        assertEquals(PieceColor.WHITE, reloaded.game().winner());
        assertEquals(GameEndReason.FORFEIT, reloaded.game().endReason());
        assertEquals(1, reloaded.game().moveCount());
    }

    @Test
    void shouldRestoreMoveCountForInProgressRoomAndContinueIncrementing() {
        RoomResponse created = roomService.createRoom("Alice");
        String roomCode = created.roomCode();
        RoomResponse joined = roomService.joinRoom(roomCode, "Bob");

        roomService.applyMove(
                roomCode,
                new RoomMoveRequest(created.playerToken(), new PositionDto(5, 0), new PositionDto(4, 1)),
                ignored -> {
                }
        );
        roomService.applyMove(
                roomCode,
                new RoomMoveRequest(joined.playerToken(), new PositionDto(2, 1), new PositionDto(3, 2)),
                ignored -> {
                }
        );

        awaitCondition(
                () -> moveHistoryRepository.countByRoomCode(roomCode) == 2,
                Duration.ofSeconds(3),
                "Both moves should be persisted"
        );

        RoomService restarted = newRestartedService();
        RoomResponse reloaded = restarted.getRoomState(roomCode);
        assertEquals(GameStatus.IN_PROGRESS, reloaded.game().status());
        assertNull(reloaded.game().winner());
        assertNull(reloaded.game().endReason());
        assertEquals(2, reloaded.game().moveCount());

        final RoomResponse[] afterNextMove = new RoomResponse[1];
        restarted.applyMove(
                roomCode,
                new RoomMoveRequest(created.playerToken(), new PositionDto(5, 2), new PositionDto(4, 3)),
                response -> afterNextMove[0] = response
        );
        assertEquals(3, afterNextMove[0].game().moveCount());
    }

    @Test
    void shouldPersistAndRestoreNoMovesEndReason() {
        Board board = new Board();
        board.setPiece(new Position(4, 3), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(3, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));

        RoomModel entity = new RoomModel();
        entity.setRoomCode("NOMOV1");
        entity.setWhitePlayerToken("w-token");
        entity.setWhiteNickname("Alice");
        entity.setBlackPlayerToken("b-token");
        entity.setBlackNickname("Bob");
        entity.setCurrentTurn(PieceColor.WHITE);
        entity.setStatus(GameStatus.IN_PROGRESS);
        entity.setBoardJson(boardJsonConverter.toJson(board));
        roomRepository.save(entity);

        RoomService active = newRestartedService();
        final RoomResponse[] broadcast = new RoomResponse[1];
        active.applyMove(
                "NOMOV1",
                new RoomMoveRequest("w-token", new PositionDto(4, 3), new PositionDto(2, 5)),
                response -> broadcast[0] = response
        );
        assertEquals(GameStatus.FINISHED, broadcast[0].game().status());
        assertEquals(PieceColor.WHITE, broadcast[0].game().winner());
        assertEquals(GameEndReason.NO_MOVES, broadcast[0].game().endReason());

        awaitCondition(
                () -> moveHistoryRepository.countByRoomCode("NOMOV1") == 1
                        && roomRepository.findById("NOMOV1")
                        .map(r -> r.getEndReason() == GameEndReason.NO_MOVES)
                        .orElse(false),
                Duration.ofSeconds(3),
                "NO_MOVES end reason and move history should be persisted"
        );

        RoomResponse reloaded = newRestartedService().getRoomState("NOMOV1");
        assertEquals(GameStatus.FINISHED, reloaded.game().status());
        assertEquals(PieceColor.WHITE, reloaded.game().winner());
        assertEquals(GameEndReason.NO_MOVES, reloaded.game().endReason());
        assertEquals(1, reloaded.game().moveCount());
        assertNull(reloaded.game().lastMove());
    }

    @Test
    void shouldIncludeLastMoveWithPathAndCapturedPositionsInGameResponse() {
        Board board = new Board();
        board.setPiece(new Position(4, 3), new Piece(PieceColor.WHITE, PieceType.PAWN));
        board.setPiece(new Position(3, 4), new Piece(PieceColor.BLACK, PieceType.PAWN));
        board.setPiece(new Position(0, 1), new Piece(PieceColor.BLACK, PieceType.PAWN));

        RoomModel entity = new RoomModel();
        entity.setRoomCode("LASTM1");
        entity.setWhitePlayerToken("w-token");
        entity.setWhiteNickname("Alice");
        entity.setBlackPlayerToken("b-token");
        entity.setBlackNickname("Bob");
        entity.setCurrentTurn(PieceColor.WHITE);
        entity.setStatus(GameStatus.IN_PROGRESS);
        entity.setBoardJson(boardJsonConverter.toJson(board));
        roomRepository.save(entity);

        RoomService active = newRestartedService();
        assertNull(active.getRoomState("LASTM1").game().lastMove());

        final RoomResponse[] broadcast = new RoomResponse[1];
        active.applyMove(
                "LASTM1",
                new RoomMoveRequest("w-token", new PositionDto(4, 3), new PositionDto(2, 5)),
                response -> broadcast[0] = response
        );

        assertNotNull(broadcast[0].game().lastMove());
        assertEquals(new PositionDto(4, 3), broadcast[0].game().lastMove().from());
        assertEquals(new PositionDto(2, 5), broadcast[0].game().lastMove().to());
        assertEquals(2, broadcast[0].game().lastMove().path().size());
        assertEquals(new PositionDto(3, 4), broadcast[0].game().lastMove().capturedPositions().getFirst());
    }
}

