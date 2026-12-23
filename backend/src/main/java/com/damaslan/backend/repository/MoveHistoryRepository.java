package com.damaslan.backend.repository;

import com.damaslan.backend.model.MoveHistoryModel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MoveHistoryRepository extends JpaRepository<MoveHistoryModel, Long> {
    List<MoveHistoryModel> findByRoomCodeOrderByPlayedAtAsc(String roomCode);
    long countByRoomCode(String roomCode);
}
