package com.chessnova.backend.controller.admin;

import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.PuzzlePayloads.*;
import com.chessnova.backend.service.PuzzleImportService;
import com.chessnova.backend.service.PuzzleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

/** The puzzle bank that assignments draw from. */
@RestController
@RequestMapping("/api/v1/admin/puzzles")
@RequiredArgsConstructor
public class AdminPuzzleController {
    private final PuzzleService puzzleService;
    private final PuzzleImportService importService;

    @GetMapping
    public Page<PuzzleResponse> search(@RequestParam(defaultValue = "0") int minRating,
                                       @RequestParam(defaultValue = "4000") int maxRating,
                                       @RequestParam(required = false) String theme,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "25") int size) {
        return puzzleService.search(minRating, maxRating, theme, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PuzzleResponse create(@Valid @RequestBody PuzzleRequest request) {
        return puzzleService.create(request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        puzzleService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /** Upload a CSV in the Lichess puzzle database format (or a slice of it). */
    @PostMapping(value = "/import/csv", consumes = "multipart/form-data")
    public ImportResult importCsv(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw ApiException.badRequest("EMPTY_FILE", "Choose a CSV file to upload");
        }
        return importService.importCsv(file.getInputStream());
    }

    /** Import puzzles by Lichess puzzle id or link. */
    @PostMapping("/import/lichess")
    public ImportResult importLichess(@Valid @RequestBody LichessImportRequest request) {
        return importService.importFromLichess(request.ids());
    }
}
