package com.damaslan.backend.service;

import com.damaslan.backend.dto.GameResponse;
import com.damaslan.backend.dto.MoveRequest;
import com.damaslan.backend.game.Game;
import org.springframework.stereotype.Service;

@Service
public class GameService {
    private Game currentGame = new Game();

    public synchronized GameResponse getCurrentGame() {
        return GameResponse.from(currentGame);
    }

    public synchronized GameResponse resetGame() {
        currentGame = new Game();
        return GameResponse.from(currentGame);
    }

    public synchronized GameResponse applyMove(MoveRequest request) {
        currentGame.applyMove(request.from().toPosition(), request.to().toPosition());
        return GameResponse.from(currentGame);
    }
}
