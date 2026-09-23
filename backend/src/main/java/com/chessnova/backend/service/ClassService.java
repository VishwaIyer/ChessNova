package com.chessnova.backend.service;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.ClassRecording;
import com.chessnova.backend.domain.ClassSchedule;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.ClassPayloads.*;
import com.chessnova.backend.repository.ClassRecordingRepository;
import com.chessnova.backend.repository.ClassScheduleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Live classes and recordings. Students only ever see their own batch's. */
@Service
@RequiredArgsConstructor
public class ClassService {
    private final ClassScheduleRepository sessions;
    private final ClassRecordingRepository recordings;
    private final Clock clock;

    /** Classes from 30 days ago to 120 days ahead, for the calendar. */
    @Transactional(readOnly = true)
    public List<ClassSessionResponse> scheduleFor(Batch batch) {
        Instant now = clock.instant();
        return sessions.findByBatchAndStartsAtBetweenOrderByStartsAtAsc(batch,
                        now.minus(Duration.ofDays(30)), now.plus(Duration.ofDays(120)))
                .stream().map(ClassSessionResponse::from).toList();
    }

    /** The class that is on now or starts next. */
    @Transactional(readOnly = true)
    public ClassSessionResponse nextClassFor(Batch batch) {
        Instant now = clock.instant();
        return sessions.findByBatchAndStartsAtAfterOrderByStartsAtAsc(batch, now.minus(Duration.ofHours(8))).stream()
                .filter(c -> c.getStartsAt().plus(Duration.ofMinutes(c.getDurationMinutes())).isAfter(now))
                .findFirst().map(ClassSessionResponse::from).orElse(null);
    }

    @Transactional(readOnly = true)
    public List<RecordingResponse> recordingsFor(Batch batch) {
        return recordings.findByBatchOrderByRecordedAtDescCreatedAtDesc(batch).stream()
                .map(RecordingResponse::from).toList();
    }

    // ----- admin ------------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<ClassSessionResponse> allSessions() {
        return sessions.findAllByOrderByStartsAtDesc().stream().map(ClassSessionResponse::from).toList();
    }

    @Transactional
    public ClassSessionResponse createSession(ClassSessionRequest request) {
        ClassSchedule session = new ClassSchedule();
        apply(session, request);
        return ClassSessionResponse.from(sessions.save(session));
    }

    @Transactional
    public ClassSessionResponse updateSession(UUID id, ClassSessionRequest request) {
        ClassSchedule session = sessions.findById(id).orElseThrow(() -> ApiException.notFound("Class"));
        apply(session, request);
        return ClassSessionResponse.from(session);
    }

    @Transactional
    public void deleteSession(UUID id) {
        sessions.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<RecordingResponse> allRecordings() {
        return recordings.findAllByOrderByCreatedAtDesc().stream().map(RecordingResponse::from).toList();
    }

    @Transactional
    public RecordingResponse createRecording(RecordingRequest request) {
        ClassRecording recording = new ClassRecording();
        apply(recording, request);
        return RecordingResponse.from(recordings.save(recording));
    }

    @Transactional
    public RecordingResponse updateRecording(UUID id, RecordingRequest request) {
        ClassRecording recording = recordings.findById(id).orElseThrow(() -> ApiException.notFound("Recording"));
        apply(recording, request);
        return RecordingResponse.from(recording);
    }

    @Transactional
    public void deleteRecording(UUID id) {
        recordings.deleteById(id);
    }

    private static void apply(ClassSchedule s, ClassSessionRequest r) {
        s.setBatch(r.batch());
        s.setTitle(r.title().trim());
        s.setDescription(r.description());
        s.setStartsAt(r.startsAt());
        s.setDurationMinutes(r.durationMinutes());
        s.setMeetingLink(r.meetingLink().trim());
    }

    private static void apply(ClassRecording rec, RecordingRequest r) {
        rec.setBatch(r.batch());
        rec.setTitle(r.title().trim());
        rec.setVideoUrl(r.videoUrl().trim());
        rec.setRecordedAt(r.recordedAt());
        rec.setDurationMinutes(r.durationMinutes());
    }
}
