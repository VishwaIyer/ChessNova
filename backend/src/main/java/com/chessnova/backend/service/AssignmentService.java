package com.chessnova.backend.service;

import com.chessnova.backend.domain.*;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.AssignmentPayloads.*;
import com.chessnova.backend.repository.*;
import com.chessnova.backend.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Admins set assignments for a batch or a single student. Puzzle items are completed automatically when
 * the student solves that puzzle; other items are marked done by the trainer screen when finished.
 */
@Service
@RequiredArgsConstructor
public class AssignmentService {
    private final AssignmentRepository assignments;
    private final AssignmentItemRepository items;
    private final AssignmentCompletionRepository completions;
    private final StudentProfileRepository students;
    private final PuzzleRepository puzzles;
    private final UserRepository users;
    private final Clock clock;

    // ----- students ---------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<AssignmentResponse> forStudent(UUID studentId, Batch batch) {
        List<Assignment> list = assignments.findForStudent(batch, studentId);
        List<UUID> itemIds = list.stream().flatMap(a -> a.getItems().stream()).map(AssignmentItem::getId).toList();
        Map<UUID, Instant> done = itemIds.isEmpty() ? Map.of()
                : completions.findForStudentAndItems(studentId, itemIds).stream()
                .collect(Collectors.toMap(c -> c.getItem().getId(), AssignmentCompletion::getCompletedAt));
        Instant now = clock.instant();
        return list.stream().map(a -> toResponse(a, done, now)).toList();
    }

    /** Marks a non-puzzle item done (openings, middlegame and endgame are checked in the browser). */
    @Transactional
    public void completeItem(UUID itemId, UserDetailsImpl user) {
        UUID studentId = user.requireStudentId();
        AssignmentItem item = visibleItem(itemId, studentId, user.getBatch());
        if (item.getItemType() == AssignmentItemType.PUZZLE) {
            throw ApiException.badRequest("SOLVE_THE_PUZZLE", "Puzzle items are completed by solving the puzzle");
        }
        markDone(item, studentId);
    }

    /** Called after a correct puzzle attempt that names an assignment item. Returns true if it counted. */
    @Transactional
    public boolean completePuzzleItem(UUID itemId, UUID puzzleId, UUID studentId, Batch batch) {
        AssignmentItem item = visibleItem(itemId, studentId, batch);
        if (item.getItemType() != AssignmentItemType.PUZZLE || !item.getItemRef().equals(puzzleId.toString())) {
            return false;
        }
        markDone(item, studentId);
        return true;
    }

    // ----- admin ------------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<AssignmentResponse> allForAdmin() {
        Instant now = clock.instant();
        return assignments.findAllForAdmin().stream().map(a -> toResponse(a, Map.of(), now)).toList();
    }

    @Transactional
    public AssignmentResponse create(AssignmentRequest request, UserDetailsImpl admin) {
        if ((request.batch() == null) == (request.studentId() == null)) {
            throw ApiException.badRequest("INVALID_TARGET", "Choose either a batch or a single student");
        }
        Assignment assignment = Assignment.builder()
                .title(request.title().trim())
                .description(request.description())
                .batch(request.batch())
                .student(request.studentId() == null ? null
                        : students.findById(request.studentId()).orElseThrow(() -> ApiException.notFound("Student")))
                .dueAt(request.dueAt())
                .createdBy(users.getReferenceById(admin.getUserId()))
                .build();
        int order = 0;
        for (AssignmentItemRequest itemRequest : request.items()) {
            assignment.getItems().add(AssignmentItem.builder()
                    .assignment(assignment)
                    .sortOrder(order++)
                    .itemType(itemRequest.type())
                    .itemRef(itemRequest.ref().trim())
                    .title(titleFor(itemRequest))
                    .build());
        }
        return toResponse(assignments.save(assignment), Map.of(), clock.instant());
    }

    @Transactional
    public void delete(UUID id) {
        assignments.deleteById(id);
    }

    @Transactional(readOnly = true)
    public AssignmentProgressResponse progress(UUID assignmentId) {
        Assignment a = assignments.findDetailedById(assignmentId).orElseThrow(() -> ApiException.notFound("Assignment"));
        List<StudentProfile> targets = a.getStudent() != null ? List.of(a.getStudent())
                : students.findWithUserByBatch(a.getBatch());
        Map<UUID, Long> counts = new HashMap<>();
        for (Object[] row : completions.countByStudentForAssignment(assignmentId)) {
            counts.put((UUID) row[0], (Long) row[1]);
        }
        List<StudentProgress> rows = targets.stream()
                .map(s -> new StudentProgress(s.getId(), s.getUser().getFullName(),
                        counts.getOrDefault(s.getId(), 0L).intValue()))
                .sorted(Comparator.comparing(StudentProgress::fullName))
                .toList();
        return new AssignmentProgressResponse(a.getId(), a.getTitle(), a.getItems().size(), rows);
    }

    // ----- internals --------------------------------------------------------------------------------

    private String titleFor(AssignmentItemRequest request) {
        if (request.type() == AssignmentItemType.PUZZLE) {
            UUID puzzleId;
            try {
                puzzleId = UUID.fromString(request.ref().trim());
            } catch (IllegalArgumentException e) {
                throw ApiException.badRequest("INVALID_PUZZLE", "Puzzle items must reference a puzzle id");
            }
            Puzzle puzzle = puzzles.findById(puzzleId).orElseThrow(() -> ApiException.notFound("Puzzle"));
            if (request.title() != null && !request.title().isBlank()) {
                return request.title().trim();
            }
            String theme = puzzle.themeList().isEmpty() ? "" : " · " + puzzle.themeList().get(0);
            return "Puzzle (" + puzzle.getRating() + ")" + theme;
        }
        return request.title() == null || request.title().isBlank() ? request.ref().trim() : request.title().trim();
    }

    private AssignmentItem visibleItem(UUID itemId, UUID studentId, Batch batch) {
        AssignmentItem item = items.findWithAssignmentById(itemId).orElseThrow(() -> ApiException.notFound("Assignment item"));
        Assignment a = item.getAssignment();
        boolean visible = (a.getBatch() != null && a.getBatch() == batch)
                || (a.getStudent() != null && a.getStudent().getId().equals(studentId));
        if (!visible) {
            throw ApiException.notFound("Assignment item");
        }
        return item;
    }

    private void markDone(AssignmentItem item, UUID studentId) {
        if (!completions.existsByItemIdAndStudentId(item.getId(), studentId)) {
            completions.save(AssignmentCompletion.builder()
                    .item(item)
                    .student(students.getReferenceById(studentId))
                    .build());
        }
    }

    private AssignmentResponse toResponse(Assignment a, Map<UUID, Instant> done, Instant now) {
        List<AssignmentItemResponse> itemResponses = a.getItems().stream()
                .map(i -> new AssignmentItemResponse(i.getId(), i.getItemType(), i.getItemRef(), i.getTitle(),
                        done.containsKey(i.getId()), done.get(i.getId())))
                .toList();
        int completed = (int) itemResponses.stream().filter(AssignmentItemResponse::completed).count();
        boolean overdue = a.getDueAt() != null && a.getDueAt().isBefore(now) && completed < itemResponses.size();
        StudentProfile student = a.getStudent();
        return new AssignmentResponse(a.getId(), a.getTitle(), a.getDescription(), a.getBatch(),
                a.getBatch() == null ? null : a.getBatch().getDisplayName(),
                student == null ? null : student.getId(),
                student == null ? null : student.getUser().getFullName(),
                a.getDueAt(), a.getCreatedAt(), itemResponses, completed, itemResponses.size(), overdue);
    }
}
