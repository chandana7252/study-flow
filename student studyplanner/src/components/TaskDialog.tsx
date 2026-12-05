import { useState } from "react";
import { Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import type { Priority, StudyTask, Subject, TaskStatus, TaskType } from "../types";
import { getStatusLabel } from "../lib/planner";
import { usePlanner } from "../context/PlannerContext";
import { Modal } from "./Modal";

const taskTypes: TaskType[] = ["Assignment", "Exam Preparation", "Revision", "Reading", "Project"];
const statuses: TaskStatus[] = ["todo", "inprogress", "review", "done"];
const priorities: Priority[] = ["Low", "Medium", "High"];

function blankTask(subjects: Subject[]): Omit<StudyTask, "id"> {
  return {
    title: "", subjectId: subjects[0]?.id ?? "", type: "Assignment", priority: "Medium", status: "todo",
    dueDate: "", estimateMinutes: 45, actualMinutes: 0, description: "", notes: "", subtasks: [],
  };
}

export function TaskDialog({ task, onClose }: { task?: StudyTask; onClose: () => void }) {
  const { subjects, addTask, updateTask, deleteTask } = usePlanner();
  const [draft, setDraft] = useState<Omit<StudyTask, "id">>(() => task ? { ...task } : blankTask(subjects));
  const [errors, setErrors] = useState<{ title?: string; subjectId?: string }>({});
  const [subtaskText, setSubtaskText] = useState("");

  function set<K extends keyof Omit<StudyTask, "id">>(key: K, value: Omit<StudyTask, "id">[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      title: draft.title.trim() ? undefined : "Enter a task title.",
      subjectId: draft.subjectId ? undefined : "Choose a subject.",
    };
    setErrors(nextErrors);
    if (nextErrors.title || nextErrors.subjectId) return;
    if (task) updateTask({ ...draft, id: task.id, title: draft.title.trim() });
    else addTask({ ...draft, title: draft.title.trim() });
    onClose();
  }

  function addSubtask() {
    const title = subtaskText.trim();
    if (!title) return;
    set("subtasks", [...draft.subtasks, { id: `sub-${Date.now()}`, title, completed: false }]);
    setSubtaskText("");
  }

  function toggleSubtask(id: string) {
    set("subtasks", draft.subtasks.map((subtask) => subtask.id === id ? { ...subtask, completed: !subtask.completed } : subtask));
  }

  function removeTask() {
    if (task && window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      deleteTask(task.id);
      onClose();
    }
  }

  return (
    <Modal title={task ? "Task details" : "Create a task"} onClose={onClose} wide>
      <form className="task-form" onSubmit={save} noValidate>
        <div className="form-grid">
          <label className="field field-span">
            <span>Task title <b aria-hidden="true">*</b></span>
            <input autoFocus value={draft.title} onChange={(event) => { set("title", event.target.value); setErrors((current) => ({ ...current, title: undefined })); }} placeholder="e.g. Finish biology lab report" aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "title-error" : undefined} />
            {errors.title && <small className="field-error" id="title-error">{errors.title}</small>}
          </label>
          <label className="field">
            <span>Subject <b aria-hidden="true">*</b></span>
            <select value={draft.subjectId} onChange={(event) => { set("subjectId", event.target.value); setErrors((current) => ({ ...current, subjectId: undefined })); }}>
              <option value="">Select a subject</option>
              {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
            {errors.subjectId && <small className="field-error">{errors.subjectId}</small>}
            {!subjects.length && <small className="field-hint">Add a subject before creating a task.</small>}
          </label>
          <label className="field">
            <span>Task type</span>
            <select value={draft.type} onChange={(event) => set("type", event.target.value as TaskType)}>{taskTypes.map((type) => <option key={type}>{type}</option>)}</select>
          </label>
          <label className="field">
            <span>Status</span>
            <select value={draft.status} onChange={(event) => set("status", event.target.value as TaskStatus)}>{statuses.map((status) => <option key={status} value={status}>{getStatusLabel(status)}</option>)}</select>
          </label>
          <label className="field">
            <span>Priority</span>
            <select value={draft.priority} onChange={(event) => set("priority", event.target.value as Priority)}>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select>
          </label>
          <label className="field">
            <span>Due date</span>
            <input type="date" value={draft.dueDate} onChange={(event) => set("dueDate", event.target.value)} />
          </label>
          <label className="field">
            <span>Estimated study time (minutes)</span>
            <input type="number" min="0" value={draft.estimateMinutes} onChange={(event) => set("estimateMinutes", Math.max(0, Number(event.target.value)))} />
          </label>
          <label className="field">
            <span>Actual study time (minutes)</span>
            <input type="number" min="0" value={draft.actualMinutes} onChange={(event) => set("actualMinutes", Math.max(0, Number(event.target.value)))} />
          </label>
          <label className="field field-span">
            <span>Description</span>
            <textarea rows={3} value={draft.description} onChange={(event) => set("description", event.target.value)} placeholder="What do you need to do?" />
          </label>
          <label className="field field-span">
            <span>Notes</span>
            <textarea rows={2} value={draft.notes} onChange={(event) => set("notes", event.target.value)} placeholder="Personal notes and reminders" />
          </label>
        </div>

        <section className="subtasks-section" aria-label="Subtasks">
          <div className="subtasks-title"><strong>Subtasks</strong><span>{draft.subtasks.filter((item) => item.completed).length}/{draft.subtasks.length} complete</span></div>
          {draft.subtasks.map((subtask) => (
            <button type="button" className={`subtask-row ${subtask.completed ? "subtask-done" : ""}`} key={subtask.id} onClick={() => toggleSubtask(subtask.id)} aria-label={`${subtask.completed ? "Mark incomplete" : "Complete"} ${subtask.title}`}>
              {subtask.completed ? <CheckCircle2 size={17} /> : <Circle size={17} />}<span>{subtask.title}</span>
            </button>
          ))}
          <div className="subtask-add">
            <input aria-label="New subtask" placeholder="Add a subtask..." value={subtaskText} onChange={(event) => setSubtaskText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addSubtask(); } }} />
            <button className="button button-quiet button-small" type="button" onClick={addSubtask}><Plus size={15} /> Add</button>
          </div>
        </section>

        <footer className="modal-actions">
          {task && <button className="button button-danger-quiet" type="button" onClick={removeTask}><Trash2 size={16} /> Delete task</button>}
          <span className="actions-spacer" />
          <button className="button button-secondary" type="button" onClick={onClose}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={!subjects.length}>{task ? "Save changes" : "Create task"}</button>
        </footer>
      </form>
    </Modal>
  );
}