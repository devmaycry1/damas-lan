package com.damaslan.backend.controller;

import com.damaslan.backend.dto.GameResponse;
import com.damaslan.backend.dto.MoveRequest;
import com.damaslan.backend.service.GameService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping(path = "/api")
public class GameController {
    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }

    @GetMapping("/game")
    public GameResponse getGame() {
        return gameService.getCurrentGame();
    }

    @PostMapping("/game/reset")
    public GameResponse resetGame() {
        return gameService.resetGame();
    }

    @PostMapping("/game/moves")
    public GameResponse makeMove(@Valid @RequestBody MoveRequest request) {
        return gameService.applyMove(request);
    }
}
