package com.damaslan.backend.model;

import com.damaslan.backend.game.GameEndReason;
import com.damaslan.backend.game.GameStatus;
import com.damaslan.backend.game.PieceColor;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "rooms")
@Setter
public class RoomModel {
    @Id
    @Column(name = "room_code", length = 6, nullable = false)
    private String roomCode;

    @Column(name = "white_player_token", nullable = false)
    private String whitePlayerToken;

    @Column(name = "white_nickname", length = 20, nullable = false)
    private String whiteNickname;

    @Column(name = "black_player_token")
    private String blackPlayerToken;

    @Column(name = "black_nickname", length = 20)
    private String blackNickname;

    @Enumerated(EnumType.STRING)
    @Column(name = "current_turn", nullable = false, length = 10)
    private PieceColor currentTurn;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 15)
    private GameStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "winner", length = 10)
    private PieceColor winner;

    @Enumerated(EnumType.STRING)
    @Column(name = "end_reason", length = 20)
    private GameEndReason endReason;

    @Lob
    @Column(name = "board_json", columnDefinition = "TEXT", nullable = false)
    private String boardJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

}
