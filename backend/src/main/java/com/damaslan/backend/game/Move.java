package com.damaslan.backend.game;

import lombok.Getter;

import java.util.List;
import java.util.Objects;

@Getter
public class Move {
    private final Position from;
    private final Position to;
    private final List<Position> path;
    private final List<Position> capturedPositions;

    public Move(Position from, Position to, List<Position> path, List<Position> capturedPositions) {
        this.from = Objects.requireNonNull(from, "Origin position cannot be null");
        this.to = Objects.requireNonNull(to, "Destination position cannot be null");
        this.path = List.copyOf(Objects.requireNonNull(path, "Path cannot be null"));
        this.capturedPositions = List.copyOf(Objects.requireNonNull(capturedPositions, "Captured positions cannot be null"));
    }

    public static Move simple(Position from, Position to) {
        return new Move(from, to, List.of(from, to), List.of());
    }

    public boolean isCapture() {
        return !capturedPositions.isEmpty();
    }

    public int captureCount() {
        return capturedPositions.size();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Move move)) return false;
        return from.equals(move.from)
                && to.equals(move.to)
                && path.equals(move.path)
                && capturedPositions.equals(move.capturedPositions);
    }

    @Override
    public int hashCode() {
        return Objects.hash(from, to, path, capturedPositions);
    }

    @Override
    public String toString() {
        return "Move{" +
                "from=" + from +
                ", to=" + to +
                ", captures=" + capturedPositions.size() +
                '}';
    }
}
