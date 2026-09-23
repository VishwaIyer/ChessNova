package com.chessnova.backend.service;

import com.chessnova.backend.config.AppProperties;
import com.chessnova.backend.domain.Puzzle;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.PuzzlePayloads.ImportResult;
import com.chessnova.backend.repository.PuzzleRepository;
import com.chessnova.backend.service.chess.ChessRules;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.wolfraam.chessgame.ChessGame;
import io.github.wolfraam.chessgame.move.Move;
import io.github.wolfraam.chessgame.notation.NotationType;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Fills the puzzle bank from Lichess (whose puzzles are free to reuse, CC0):
 * <ul>
 *   <li>CSV upload in the format of the Lichess puzzle database
 *       (PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags).
 *       There the FEN is the position before the opponent's move, and Moves starts with that move.</li>
 *   <li>Lichess puzzle ids or links, fetched one by one from the public Lichess API.</li>
 * </ul>
 * Every puzzle is replayed with the chess rules before it is saved, so broken puzzles never reach students.
 */
@Slf4j
@Service
public class PuzzleImportService {
    static final int MAX_CSV_ROWS = 20_000;
    private static final Pattern LICHESS_ID = Pattern.compile("(?:training/)?([A-Za-z0-9]{5})$");

    private final PuzzleRepository puzzles;
    private final ObjectMapper objectMapper;
    private final HttpClient http;
    private final String lichessBaseUrl;

    public PuzzleImportService(PuzzleRepository puzzles, ObjectMapper objectMapper, AppProperties properties) {
        this.puzzles = puzzles;
        this.objectMapper = objectMapper;
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        this.lichessBaseUrl = properties.lichess().baseUrl();
    }

    @Transactional
    public ImportResult importCsv(InputStream input) throws IOException {
        Counter counter = new Counter();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(input, StandardCharsets.UTF_8))) {
            String line;
            int row = 0;
            while ((line = reader.readLine()) != null) {
                row++;
                if (row == 1 && line.startsWith("PuzzleId")) {
                    continue; // header
                }
                if (line.isBlank()) {
                    continue;
                }
                if (counter.total() >= MAX_CSV_ROWS) {
                    counter.error("Stopped after " + MAX_CSV_ROWS + " rows; split the file to import more");
                    break;
                }
                importCsvLine(line, row, counter);
            }
        }
        return counter.result();
    }

    private void importCsvLine(String line, int row, Counter counter) {
        String[] f = line.split(",", -1);
        if (f.length < 8) {
            counter.error("Row " + row + ": expected at least 8 columns");
            return;
        }
        String source = "lichess:" + f[0].trim();
        if (puzzles.existsBySource(source)) {
            counter.skipped++;
            return;
        }
        try {
            List<String> moves = Arrays.asList(f[2].trim().split("\\s+"));
            ChessGame game = new ChessGame(f[1].trim());
            Move setup = ChessRules.legalMove(game, moves.get(0));
            if (setup == null) {
                throw new IllegalArgumentException("first move is illegal");
            }
            game.playMove(setup);
            List<String> solution = moves.subList(1, moves.size());
            save(game.getFen(), solution, moves.get(0), Integer.parseInt(f[3].trim()), f[7].trim(), source);
            counter.imported++;
        } catch (RuntimeException e) {
            counter.error("Row " + row + " (" + f[0] + "): " + e.getMessage());
        }
    }

    /** Imports puzzles by Lichess id or link (e.g. "https://lichess.org/training/00sHx"). */
    @Transactional
    public ImportResult importFromLichess(List<String> idsOrLinks) {
        Counter counter = new Counter();
        for (String raw : idsOrLinks) {
            Matcher m = LICHESS_ID.matcher(raw.trim());
            if (!m.find()) {
                counter.error(raw + ": not a Lichess puzzle id");
                continue;
            }
            String id = m.group(1);
            String source = "lichess:" + id;
            if (puzzles.existsBySource(source)) {
                counter.skipped++;
                continue;
            }
            try {
                JsonNode body = fetch("/api/puzzle/" + id);
                JsonNode puzzle = body.path("puzzle");
                List<String> sanMoves = Arrays.stream(body.path("game").path("pgn").asText().trim().split("\\s+"))
                        .filter(s -> !s.isBlank()).toList();
                ChessGame game = new ChessGame();
                game.playMoves(NotationType.SAN, sanMoves);
                Move last = game.getLastMove();
                List<String> solution = new ArrayList<>();
                puzzle.path("solution").forEach(n -> solution.add(n.asText()));
                List<String> themes = new ArrayList<>();
                puzzle.path("themes").forEach(n -> themes.add(n.asText()));
                String lastUci = last == null ? null : toUci(last);
                save(game.getFen(), solution, lastUci, puzzle.path("rating").asInt(1500), String.join(" ", themes), source);
                counter.imported++;
            } catch (ApiException e) {
                throw e;
            } catch (Exception e) {
                counter.error(id + ": " + e.getMessage());
            }
        }
        return counter.result();
    }

    private static String toUci(Move move) {
        String promotion = move.promotion == null ? "" : switch (move.promotion) {
            case QUEEN -> "q";
            case ROOK -> "r";
            case BISHOP -> "b";
            case KNIGHT -> "n";
            default -> "";
        };
        return move.from.name().toLowerCase() + move.to.name().toLowerCase() + promotion;
    }

    private void save(String fen, List<String> solution, String lastMove, int rating, String themes, String source) {
        if (solution.isEmpty()) {
            throw new IllegalArgumentException("no solution moves");
        }
        ChessRules.replay(fen, solution); // throws if any move is illegal
        puzzles.save(Puzzle.builder()
                .fen(fen)
                .solution(String.join(" ", solution))
                .lastMove(lastMove != null && lastMove.length() <= 5 ? lastMove : null)
                .rating(Math.max(400, Math.min(3200, rating)))
                .themes(themes.length() > 500 ? themes.substring(0, 500) : themes)
                .source(source)
                .build());
    }

    private JsonNode fetch(String path) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder(URI.create(lichessBaseUrl + path))
                .timeout(Duration.ofSeconds(10))
                .header("Accept", "application/json")
                .header("User-Agent", "ChessNova academy puzzle import")
                .GET().build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() == 429) {
            throw ApiException.conflict("LICHESS_RATE_LIMIT", "Lichess asked us to slow down; try again in a minute");
        }
        if (response.statusCode() != 200) {
            throw new IOException("Lichess answered " + response.statusCode());
        }
        return objectMapper.readTree(response.body());
    }

    private static final class Counter {
        int imported;
        int skipped;
        final List<String> errors = new ArrayList<>();

        void error(String message) {
            if (errors.size() < 50) {
                errors.add(message);
            }
        }

        int total() {
            return imported + skipped + errors.size();
        }

        ImportResult result() {
            return new ImportResult(imported, skipped, errors.size(), errors);
        }
    }
}
