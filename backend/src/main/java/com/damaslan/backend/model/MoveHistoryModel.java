package com.damaslan.backend.model;

import com.damaslan.backend.game.PieceColor;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "move_history")
@Getter
@Setter
public class MoveHistoryModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_code", length = 6, nullable = false)
    private String roomCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "player_color", length = 10, nullable = false)
    private PieceColor playerColor;

    @Column(name = "from_row", nullable = false)
    private int fromRow;

    @Column(name = "from_col", nullable = false)
    private int fromCol;

    @Column(name = "to_row", nullable = false)
    private int toRow;

    @Column(name = "to_col", nullable = false)
    private int toCol;

    @Column(name = "captures_count", nullable = false)
    private int capturesCount;

    @Column(name = "played_at", nullable = false, updatable = false)
    private LocalDateTime playedAt;

    @PrePersist
    protected void onCreate() {
        this.playedAt = LocalDateTime.now();
    }

}
