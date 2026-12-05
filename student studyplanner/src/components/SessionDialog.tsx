import { useState } from "react";
import type { StudySession } from "../types";
import { usePlanner } from "../context/PlannerContext";
import { Modal } from "./Modal";

function todayString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function SessionDialog({ session, initialDate, onClose }: { session?: StudySession; initialDate?: string; onClose: () => void }) {
  const { subjects, tasks, addSession, updateSession } = usePlanner();
  const [subjectId, setSubjectId] = useState(session?.subjectId ?? subjects[0]?.id ?? "");
  const [taskId, setTaskId] = useState(session?.taskId ?? "");
  const [date, setDate] = useState(session?.date ?? initialDate ?? todayString());
  const [startTime, setStartTime] = useState(session?.startTime ?? "09:00");
  const [duration, setDuration] = useState(session?.durationMinutes ?? 45);
  const [error, setError] = useState("");

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subjectId || !date || !startTime || duration < 1 || duration > 720) {
      setError("Choose a subject, date, start time, and a duration between 1 and 720 minutes.");
      return;
    }
    const value = { subjectId, taskId, date, startTime, durationMinutes: duration, completed: session?.completed ?? false };
    if (session) updateSession({ ...value, id: session.id });
    else addSession(value);
    onClose();
  }

  return (
    <Modal title={session ? "Edit study session" : "Schedule a study session"} onClose={onClose}>
      <form className="task-form" onSubmit={save} noValidate>
        <div className="form-grid">
          <label className="field field-span"><span>Subject <b aria-hidden="true">*</b></span>
            <select value={subjectId} onChange={(event) => setSubjectId(event.target.value)}><option value="">Select a subject</option>{subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.name}</option>)}</select>
          </label>
          <label className="field field-span"><span>Linked task (optional)</span>
            <select value={taskId} onChange={(event) => setTaskId(event.target.value)}><option value="">No linked task</option>{tasks.filter((task) => task.subjectId === subjectId && task.status !== "done").map((task) => <option value={task.id} key={task.id}>{task.id} · {task.title}</option>)}</select>
          </label>
          <label className="field"><span>Date <b aria-hidden="true">*</b></span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
          <label className="field"><span>Start time <b aria-hidden="true">*</b></span><input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label>
          <label className="field field-span"><span>Duration in minutes <b aria-hidden="true">*</b></span><input type="number" min="1" max="720" value={duration} onChange={(event) => setDuration(Number(event.target.value))} /></label>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        {!subjects.length && <p className="field-hint">Add a subject before scheduling a session.</p>}
        <footer className="modal-actions">
          <span className="actions-spacer" /><button className="button button-secondary" type="button" onClick={onClose}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={!subjects.length}>{session ? "Save session" : "Schedule session"}</button>
        </footer>
      </form>
    </Modal>
  );
}
