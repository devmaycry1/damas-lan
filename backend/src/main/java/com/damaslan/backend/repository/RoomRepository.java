package com.damaslan.backend.repository;

import com.damaslan.backend.model.RoomModel;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomRepository extends JpaRepository<RoomModel, String> {
}
