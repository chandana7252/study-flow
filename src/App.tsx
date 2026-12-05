import { useEffect, useMemo, useState } from "react";
import type * as React from "react";
import {
  ArrowDownWideNarrow, ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2, FileText, LogOut,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, LayoutDashboard,
  List, Menu, Moon, MoreHorizontal, Plus, Search, Settings, Sun, Target, Timer, Trash2,
  X, PanelLeftClose, PanelLeftOpen,
} from "lucide-react";
import type { Priority, StudySession, StudyTask, Subject, TaskStatus, ViewName } from "./types";
import { createDemoData, filterTasks, formatDate, getStatusLabel, isOverdue, plannerStorageKey, savePlannerData } from "./lib/planner";
import { clearLocalSession, createLocalAccount, getLocalSession, setLocalSession, signInLocalAccount, type LocalAccount } from "./lib/auth";
import { PlannerProvider, usePlanner } from "./context/PlannerContext";
import { Modal } from "./components/Modal";
import { TaskDialog } from "./components/TaskDialog";
import { SessionDialog } from "./components/SessionDialog";
import { NotesLibrary } from "./components/NotesLibrary";

const navigation: { name: ViewName; icon: typeof LayoutDashboard }[] = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Study Board", icon: List },
  { name: "Calendar", icon: CalendarDays },
  { name: "Subjects", icon: BookOpen },
  { name: "Notes", icon: FileText },
  { name: "Settings", icon: Settings },
];
const statuses: TaskStatus[] = ["todo", "inprogress", "review", "done"];
const statusClass: Record<TaskStatus, string> = { todo: "status-todo", inprogress: "status-progress", review: "status-review", done: "status-done" };
const priorityClass: Record<Priority, string> = { Low: "priority-low", Medium: "priority-medium", High: "priority-high" };

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function todayKey() { return dateKey(new Date()); }
function dateOffset(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}
function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "S";
}

function AppShell({ account, onSignOut }: { account: LocalAccount; onSignOut: () => void }) {
  const { tasks, settings } = usePlanner();
  const [view, setView] = useState<ViewName>("Dashboard");
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [taskDialog, setTaskDialog] = useState<StudyTask | "new" | null>(null);
  const [sessionDialog, setSessionDialog] = useState<StudySession | "new" | null>(null);
  const [initialSessionDate, setInitialSessionDate] = useState<string | undefined>();
  const [subjectDialog, setSubjectDialog] = useState<Subject | "new" | null>(null);

  const openTask = (task?: StudyTask) => setTaskDialog(task ?? "new");
  const openSession = (session?: StudySession, date?: string) => {
    setInitialSessionDate(date);
    setSessionDialog(session ?? "new");
  };
  const navigate = (next: ViewName) => {
    setView(next);
    setMobileNavOpen(false);
    setProfileOpen(false);
  };

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobileNavOpen ? "sidebar-mobile-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><BookOpen size={19} strokeWidth={2.2} /></div>
          {!collapsed && <span className="brand-name">study<span>flow</span></span>}
          <button className="icon-button sidebar-collapse" type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>
        {!collapsed && <div className="workspace-label">MY WORKSPACE <ChevronDown size={13} /></div>}
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button type="button" key={name} title={collapsed ? name : undefined} aria-current={view === name ? "page" : undefined} className={`nav-link ${view === name ? "nav-link-active" : ""}`} onClick={() => navigate(name)}>
              <Icon size={18} /><span>{name}</span>{name === "Study Board" && !collapsed && <span className="nav-count">{tasks.filter((task) => task.status !== "done").length}</span>}
            </button>
          ))}
        </nav>
        {!collapsed && (
          <div className="sidebar-bottom">
            <div className="sidebar-week-card">
              <div className="week-card-icon"><Target size={17} /></div>
              <strong>Small steps add up</strong>
              <p>{tasks.filter((task) => task.status === "done").length} tasks completed so far. Keep your momentum going!</p>
              <button type="button" onClick={() => navigate("Study Board")}>View your board <ArrowRight size={14} /></button>
            </div>
            <div className="sidebar-note"><CircleHelp size={15} /><span>Your planner is saved on this device.</span></div>
          </div>
        )}
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" type="button" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{view}</strong></div>
          <div className="topbar-actions">
            <label className="global-search">
              <Search size={16} />
              <input aria-label="Search tasks" placeholder="Search tasks..." value={query} onChange={(event) => setQuery(event.target.value)} />
              <kbd><Command size={11} /> K</kbd>
            </label>
            <button className="button button-primary top-create" aria-label="Create task" onClick={() => openTask()}><Plus size={16} /><span>Create task</span></button>
            <div className="profile-wrap">
              <button className="profile-button" aria-label="Open student profile menu" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}>
                <span className="avatar">{initials(settings.displayName)}</span><ChevronDown size={14} />
              </button>
              {profileOpen && <div className="profile-menu">
                <strong>{settings.displayName}</strong><span>{account.email}</span>
                <button type="button" onClick={() => navigate("Settings")}><Settings size={15} /> Settings</button>
                <button type="button" onClick={onSignOut}><LogOut size={15} /> Sign out</button>
                <p>Changes stay on this device.</p>
              </div>}
            </div>
          </div>
        </header>

        <main className="page-content">
          {view === "Dashboard" && <Dashboard query={query} onCreateTask={() => openTask()} onCreateSession={() => openSession()} onOpenTask={openTask} />}
          {view === "Study Board" && <StudyBoard query={query} onOpenTask={openTask} />}
          {view === "Calendar" && <CalendarView query={query} onOpenTask={openTask} onOpenSession={openSession} onCreateTask={openTask} onCreateSession={openSession} />}
          {view === "Subjects" && <SubjectsView onEdit={(subject) => setSubjectDialog(subject)} onCreate={() => setSubjectDialog("new")} onOpenTask={openTask} />}
          {view === "Notes" && <NotesLibrary accountId={account.email} />}
          {view === "Settings" && <SettingsView />}
        </main>
      </div>

      {taskDialog && <TaskDialog task={taskDialog === "new" ? undefined : taskDialog} onClose={() => setTaskDialog(null)} />}
      {sessionDialog && <SessionDialog session={sessionDialog === "new" ? undefined : sessionDialog} initialDate={initialSessionDate} onClose={() => setSessionDialog(null)} />}
      {subjectDialog && <SubjectDialog subject={subjectDialog === "new" ? undefined : subjectDialog} onClose={() => setSubjectDialog(null)} />}
    </div>
  );
}

function LoginPage({ onAuthenticated }: { onAuthenticated: (account: LocalAccount, isNew: boolean) => void }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      if (mode === "signup") {
        onAuthenticated(await createLocalAccount(name, email, password), true);
      } else {
        onAuthenticated(await signInLocalAccount(email, password), false);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to access this local account.");
    } finally {
      setPending(false);
    }
  }

  return <main className="login-page">
    <section className="login-aside">
      <div className="login-brand"><span className="brand-mark"><BookOpen size={19} /></span><span className="brand-name">study<span>flow</span></span></div>
      <div className="login-aside-copy">
        <span className="login-kicker">A LITTLE MORE FOCUS. A LOT LESS STRESS.</span>
        <h1>Make room for<br />your next big idea.</h1>
        <p>Bring your classes, deadlines, and study sessions into one calm, organized space.</p>
        <div className="login-preview">
          <div className="login-preview-top"><span><i /> TODAY'S PLAN</span><span>3 sessions</span></div>
          <div className="login-preview-line"><span className="preview-check"><Check size={12} /></span><span><b>Biology review</b><small>9:30 AM · 45 min</small></span><i className="preview-color" /></div>
          <div className="login-preview-line"><span className="preview-empty" /><span><b>Math practice</b><small>2:00 PM · 30 min</small></span><i className="preview-color preview-purple" /></div>
        </div>
      </div>
      <div className="login-aside-foot"><span>Designed for your study rhythm.</span><span>Made for students, by students</span></div>
    </section>
    <section className="login-main">
      <div className="login-card">
        <div className="login-mobile-brand"><span className="brand-mark"><BookOpen size={18} /></span><span className="brand-name">study<span>flow</span></span></div>
        <span className="login-welcome">{mode === "signin" ? "WELCOME BACK" : "GET STARTED"}</span>
        <h2>{mode === "signin" ? "Your study space awaits." : "Create your account."}</h2>
        <p className="login-intro">{mode === "signin" ? "Sign in to continue to your StudyFlow planner." : "Set up an account for this device."}</p>
        <form className="login-form" onSubmit={submit} noValidate autoComplete="off">
          {mode === "signup" && <label className="field"><span>Your name</span><input autoFocus autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex Morgan" required /></label>}
          <label className="field"><span>Email address</span><input autoFocus={mode === "signin"} type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
          <label className="field"><span>Password</span><input type="password" autoComplete="off" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"} minLength={mode === "signup" ? 8 : undefined} required /></label>
          {error && <span className="field-error" role="alert">{error}</span>}
          <button type="submit" className="button button-primary login-submit" disabled={pending}>{pending ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"} <ArrowRight size={16} /></button>
        </form>
        <p className="login-toggle">{mode === "signin" ? "New to StudyFlow?" : "Already have an account?"}<button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}>{mode === "signin" ? "Create an account" : "Sign in"}</button></p>
        <div className="login-local-note"><span className="login-lock">✓</span><span><strong>Stored only on this device</strong><small>Passwords are salted and hashed locally. No server, cloud sync, or cross-device recovery.</small></span></div>
      </div>
      <p className="login-footer">Your focus, your pace. <span>StudyFlow</span></p>
    </section>
  </main>;
}

function PageHeading({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description?: string; children?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="heading-actions">{children}</div>}</div>;
}

function Dashboard({ query, onCreateTask, onCreateSession, onOpenTask }: { query: string; onCreateTask: () => void; onCreateSession: () => void; onOpenTask: (task: StudyTask) => void }) {
  const { tasks, subjects, sessions, settings } = usePlanner();
  const todaySessions = sessions.filter((session) => session.date === todayKey()).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const openTasks = tasks.filter((task) => task.status !== "done");
  const upcomingExams = tasks.filter((task) => task.type === "Exam Preparation" && task.dueDate >= todayKey() && task.status !== "done").length;
  const plannedMinutes = sessions.filter((session) => session.date >= todayKey() && !session.completed).reduce((sum, session) => sum + session.durationMinutes, 0);
  const deadlines = filterTasks(openTasks, { query }).sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999")).slice(0, 5);
  const timer = <PomodoroTimer />;

  return (
    <>
      <PageHeading eyebrow="YOUR STUDY SPACE" title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, ${settings.displayName.split(" ")[0]}.`} description="Here’s your study space at a glance. One thing at a time." />
      <section className="metrics-grid" aria-label="Study overview">
        <MetricCard title="Open tasks" value={openTasks.length} detail="Across all subjects" icon={<List size={17} />} tone="blue" />
        <MetricCard title="Completed" value={tasks.filter((task) => task.status === "done").length} detail="Nice progress!" icon={<CheckCircle2 size={17} />} tone="green" />
        <MetricCard title="Upcoming exams" value={upcomingExams} detail="Needs your attention" icon={<BookOpen size={17} />} tone="purple" />
        <MetricCard title="Planned hours" value={`${(plannedMinutes / 60).toFixed(1)}h`} detail="Scheduled from today" icon={<Clock3 size={17} />} tone="orange" />
      </section>

      <div className="dashboard-grid">
        <section className="panel schedule-panel">
          <div className="panel-heading"><div><h2>Today’s study plan</h2><p>{new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</p></div><button className="button button-quiet button-small" onClick={onCreateSession}><Plus size={15} /> Schedule</button></div>
          {todaySessions.length ? <div className="schedule-list">{todaySessions.map((session) => {
            const subject = subjects.find((item) => item.id === session.subjectId);
            const task = tasks.find((item) => item.id === session.taskId);
            return <button className="schedule-row" key={session.id} onClick={() => task && onOpenTask(task)}>
              <span className="schedule-time">{session.startTime}</span><span className="schedule-line" style={{ backgroundColor: subject?.color ?? "#94a3b8" }} />
              <span className="schedule-details"><strong>{task?.title ?? `${subject?.name ?? "Study"} session`}</strong><span>{subject?.name ?? "Subject removed"} · {session.durationMinutes} min</span></span>
              <span className={`schedule-status ${session.completed ? "schedule-complete" : ""}`}>{session.completed ? "Done" : "Planned"}</span>
            </button>;
          })}</div> : <EmptyState title="Nothing planned for today" text="Add a focused study session to your schedule." action="Schedule a session" onAction={onCreateSession} />}
          <div className="schedule-footer"><span><span className="small-dot dot-blue" /> {todaySessions.reduce((sum, session) => sum + session.durationMinutes, 0)} min planned today</span><button onClick={onCreateTask}>Add a task <ArrowRight size={14} /></button></div>
        </section>

        <section className="panel pomodoro-panel">
          <div className="panel-heading"><div><h2>Focus timer</h2><p>A little focus goes a long way</p></div><span className="timer-badge"><Timer size={14} /> POMODORO</span></div>
          {timer}
        </section>

        <section className="panel deadlines-panel">
          <div className="panel-heading"><div><h2>Upcoming deadlines</h2><p>Your next things to focus on</p></div></div>
          {deadlines.length ? <div className="deadline-list">{deadlines.map((task) => {
            const subject = subjects.find((item) => item.id === task.subjectId);
            const overdue = isOverdue(task);
            return <button key={task.id} className="deadline-row" onClick={() => onOpenTask(task)}>
              <span className="subject-color-dot" style={{ backgroundColor: subject?.color ?? "#a3adbd" }} />
              <span className="deadline-main"><strong>{task.title}</strong><span>{subject?.name ?? "Unknown subject"} · {task.id}</span></span>
              <span className={`deadline-date ${overdue ? "text-overdue" : ""}`}>{overdue ? "Overdue" : formatDate(task.dueDate)}</span>
            </button>;
          })}</div> : <EmptyState title={query ? "No matching deadlines" : "All caught up"} text={query ? "Try another search." : "Your upcoming work will show here."} />}
        </section>

        <section className="panel progress-panel">
          <div className="panel-heading"><div><h2>Subject progress</h2><p>Completed tasks in each subject</p></div><BookOpen size={17} className="muted-icon" /></div>
          <div className="progress-list">{subjects.map((subject) => {
            const subjectTasks = tasks.filter((task) => task.subjectId === subject.id);
            const complete = subjectTasks.filter((task) => task.status === "done").length;
            const progress = subjectTasks.length ? Math.round((complete / subjectTasks.length) * 100) : 0;
            return <div className="progress-item" key={subject.id}>
              <div className="progress-label"><span><i style={{ backgroundColor: subject.color }} />{subject.name}</span><span>{complete}/{subjectTasks.length} tasks</span></div>
              <div className="progress-track" role="progressbar" aria-label={`${subject.name} completion`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%`, backgroundColor: subject.color }} /></div>
            </div>;
          })}{!subjects.length && <p className="muted-copy">Create a subject to start tracking progress.</p>}</div>
        </section>
      </div>
    </>
  );
}

function MetricCard({ title, value, detail, icon, tone }: { title: string; value: string | number; detail: string; icon: React.ReactNode; tone: string }) {
  return <article className="metric-card"><div className={`metric-icon metric-${tone}`}>{icon}</div><span className="metric-title">{title}</span><strong>{value}</strong><small>{detail}</small></article>;
}

function EmptyState({ title, text, action, onAction }: { title: string; text: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><div className="empty-icon"><BookOpen size={19} /></div><strong>{title}</strong><p>{text}</p>{action && onAction && <button className="button button-quiet button-small" onClick={onAction}><Plus size={15} />{action}</button>}</div>;
}

function PomodoroTimer() {
  const { settings, tasks, subjects, addSession, updateTask, updateSettings } = usePlanner();
  const [phase, setPhase] = useState<"study" | "break">("study");
  const [seconds, setSeconds] = useState(settings.studyMinutes * 60);
  const [running, setRunning] = useState(false);
  const [taskId, setTaskId] = useState("");
  const duration = phase === "study" ? settings.studyMinutes : settings.breakMinutes;
  const subjectId = tasks.find((task) => task.id === taskId)?.subjectId ?? subjects[0]?.id ?? "";

  useEffect(() => {
    if (!running) return;
    const timerId = window.setInterval(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [running]);

  useEffect(() => {
    if (!running || seconds !== 0) return;
    setRunning(false);
    if (phase === "study") {
      const date = new Date();
      addSession({ subjectId, taskId, date: dateKey(date), startTime: `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`, durationMinutes: settings.studyMinutes, completed: true });
      const linkedTask = tasks.find((task) => task.id === taskId);
      if (linkedTask) updateTask({ ...linkedTask, actualMinutes: linkedTask.actualMinutes + settings.studyMinutes });
      setPhase("break");
      setSeconds(settings.breakMinutes * 60);
    } else {
      setPhase("study");
      setSeconds(settings.studyMinutes * 60);
    }
  }, [running, seconds, phase, addSession, subjectId, taskId, settings, tasks, updateTask]);

  useEffect(() => {
    if (!running) setSeconds(duration * 60);
  }, [duration, running]);

  const display = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const progress = duration ? ((duration * 60 - seconds) / (duration * 60)) * 100 : 0;
  return <div className="timer-content">
    <div className={`timer-ring ${phase === "break" ? "timer-ring-break" : ""}`} style={{ background: `conic-gradient(${phase === "study" ? "#5c6ee5" : "#20a879"} ${progress}%, var(--border-subtle) ${progress}% 100%)` }}>
      <div className="timer-ring-inner"><span>{phase === "study" ? "FOCUS TIME" : "BREAK TIME"}</span><strong>{display}</strong><small>{running ? "You’ve got this" : "Ready when you are"}</small></div>
    </div>
    <label className="timer-task-select"><span>Focus on</span><select value={taskId} onChange={(event) => setTaskId(event.target.value)} disabled={running}><option value="">Just study</option>{tasks.filter((task) => task.status !== "done").map((task) => <option value={task.id} key={task.id}>{task.title}</option>)}</select></label>
    <div className="timer-actions">
      <button className="button button-primary timer-start" onClick={() => setRunning(!running)}>{running ? "Pause timer" : "Start focus"}</button>
      <button className="icon-button timer-reset" aria-label="Reset timer" onClick={() => { setRunning(false); setSeconds(duration * 60); }}><X size={15} /></button>
    </div>
    <div className="timer-settings"><label>Focus <input aria-label="Focus duration in minutes" type="number" min="1" max="120" value={settings.studyMinutes} onChange={(event) => { const value = Number(event.target.value); if (value > 0 && value <= 120) updateSettings({ ...settings, studyMinutes: value }); }} /> min</label><span>·</span><label>Break <input aria-label="Break duration in minutes" type="number" min="1" max="60" value={settings.breakMinutes} onChange={(event) => { const value = Number(event.target.value); if (value > 0 && value <= 60) updateSettings({ ...settings, breakMinutes: value }); }} /> min</label></div>
    {phase === "break" && seconds === 0 && <span className="sr-only" role="status">Break complete. Ready to focus again.</span>}
  </div>;
}

function TaskCard({ task, onOpen, onStatusChange, onDragStart }: { task: StudyTask; onOpen: () => void; onStatusChange: (status: TaskStatus) => void; onDragStart?: (event: React.DragEvent) => void }) {
  const { subjects } = usePlanner();
  const subject = subjects.find((item) => item.id === task.subjectId);
  return <article className="task-card" draggable onDragStart={onDragStart} onClick={onOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }} tabIndex={0} aria-label={`${task.id}, ${task.title}`}>
    <div className="task-card-top"><span className="task-id">{task.id}</span><span className={`priority-pill ${priorityClass[task.priority]}`}><i />{task.priority}</span></div>
    <h3>{task.title}</h3>
    <div className="task-card-tags"><span className="subject-pill"><i style={{ backgroundColor: subject?.color ?? "#a3adbd" }} />{subject?.name ?? "No subject"}</span><span className="task-type">{task.type}</span></div>
    <div className="task-card-bottom"><span className={isOverdue(task) ? "text-overdue" : ""}><CalendarDays size={13} />{task.dueDate ? formatDate(task.dueDate) : "No due date"}</span><span><Clock3 size={13} />{task.estimateMinutes}m</span></div>
    <div className="task-card-status"><span className={`status-pill ${statusClass[task.status]}`}><i />{getStatusLabel(task.status)}</span><select aria-label={`Change status for ${task.title}`} value={task.status} onClick={(event) => event.stopPropagation()} onChange={(event) => { event.stopPropagation(); onStatusChange(event.target.value as TaskStatus); }}><option value="todo">To Do</option><option value="inprogress">In Progress</option><option value="review">Review</option><option value="done">Done</option></select></div>
  </article>;
}

function StudyBoard({ query, onOpenTask }: { query: string; onOpenTask: (task: StudyTask) => void }) {
  const { tasks, subjects, updateTask } = usePlanner();
  const [subjectFilter, setSubjectFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "">("");
  const [sortByDeadline, setSortByDeadline] = useState(false);
  const [listView, setListView] = useState(false);
  const filtered = useMemo(() => filterTasks(tasks, { query, subjectId: subjectFilter, priority: priorityFilter }), [tasks, query, subjectFilter, priorityFilter]);
  function onDrop(event: React.DragEvent, status: TaskStatus) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/plain");
    const task = tasks.find((item) => item.id === taskId);
    if (task && task.status !== status) updateTask({ ...task, status });
  }
  function tasksFor(status: TaskStatus) {
    const items = filtered.filter((task) => task.status === status);
    return sortByDeadline ? items.sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999")) : items;
  }
  return <>
    <PageHeading eyebrow="YOUR WORK, YOUR PACE" title="Study board" description="Keep every assignment moving, one step at a time." />
    <section className="board-toolbar" aria-label="Board filters">
      <div className="filter-group">
        <label className="filter-select"><BookOpen size={15} /><select aria-label="Filter by subject" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">All subjects</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select><ChevronDown size={13} /></label>
        <label className="filter-select"><Target size={15} /><select aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as Priority | "")}><option value="">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select><ChevronDown size={13} /></label>
        <button className={`button button-quiet button-small ${sortByDeadline ? "filter-active" : ""}`} onClick={() => setSortByDeadline(!sortByDeadline)}><ArrowDownWideNarrow size={15} /> Deadline</button>
      </div>
      <div className="view-switch" role="group" aria-label="Board display">
        <button className={!listView ? "view-selected" : ""} aria-pressed={!listView} onClick={() => setListView(false)}><LayoutDashboard size={15} /> Board</button>
        <button className={listView ? "view-selected" : ""} aria-pressed={listView} onClick={() => setListView(true)}><List size={15} /> List</button>
      </div>
    </section>
    {listView ? <section className="panel board-list" aria-label="Tasks list">
      {filtered.length ? <div className="task-table-wrap"><table><thead><tr><th>Task</th><th>Subject</th><th>Priority</th><th>Due date</th><th>Estimate</th><th>Status</th></tr></thead><tbody>{filtered.map((task) => {
        const subject = subjects.find((item) => item.id === task.subjectId);
        return <tr key={task.id} onClick={() => onOpenTask(task)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") onOpenTask(task); }}><td><small>{task.id}</small><strong>{task.title}</strong></td><td>{subject?.name ?? "No subject"}</td><td><span className={`priority-pill ${priorityClass[task.priority]}`}><i />{task.priority}</span></td><td className={isOverdue(task) ? "text-overdue" : ""}>{task.dueDate ? formatDate(task.dueDate) : "—"}</td><td>{task.estimateMinutes} min</td><td><select aria-label={`Change status for ${task.title}`} value={task.status} onClick={(event) => event.stopPropagation()} onChange={(event) => updateTask({ ...task, status: event.target.value as TaskStatus })}>{statuses.map((status) => <option value={status} key={status}>{getStatusLabel(status)}</option>)}</select></td></tr>;
      })}</tbody></table></div> : <EmptyState title="No tasks match these filters" text="Try clearing a filter or search for something else." />}
    </section> : <section className="board-columns" aria-label="Kanban board">
      {statuses.map((status) => <div key={status} className="board-column" onDragOver={(event) => event.preventDefault()} onDrop={(event) => onDrop(event, status)}>
        <div className="column-heading"><span className={`column-dot ${statusClass[status]}`} /><h2>{getStatusLabel(status)}</h2><span className="column-count">{tasksFor(status).length}</span></div>
        <div className="column-cards">{tasksFor(status).map((task) => <TaskCard key={task.id} task={task} onOpen={() => onOpenTask(task)} onStatusChange={(nextStatus) => updateTask({ ...task, status: nextStatus })} onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)} />)}
          {!tasksFor(status).length && <div className="column-empty">{filtered.length ? "No tasks here yet" : "No matching tasks"}</div>}
        </div>
      </div>)}
    </section>}
    <p className="board-hint">Tip: drag tasks between columns, or use each card’s status menu. Your updates save automatically.</p>
  </>;
}

function CalendarView({ query, onOpenTask, onOpenSession, onCreateTask, onCreateSession }: { query: string; onOpenTask: (task: StudyTask) => void; onOpenSession: (session?: StudySession, date?: string) => void; onCreateTask: (task?: StudyTask) => void; onCreateSession: (session?: StudySession, date?: string) => void }) {
  const { tasks, sessions, subjects } = usePlanner();
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [mode, setMode] = useState<"month" | "week">("month");
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const filteredTasks = filterTasks(tasks, { query });
  const selectedDateObject = new Date(`${selectedDate}T12:00:00`);
  const days = mode === "month"
    ? (() => {
      const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() - ((first.getDay() + 6) % 7));
      return Array.from({ length: 42 }, (_, index) => dateOffset(start, index));
    })()
    : (() => {
      const start = dateOffset(selectedDateObject, -((selectedDateObject.getDay() + 6) % 7));
      return Array.from({ length: 7 }, (_, index) => dateOffset(start, index));
    })();

  const move = (delta: number) => {
    if (mode === "month") setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1));
    else setSelectedDate(dateKey(dateOffset(selectedDateObject, delta * 7)));
  };
  const monthTitle = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(mode === "month" ? cursor : selectedDateObject);
  const weekTitle = mode === "week" ? `${formatDate(dateKey(days[0]), { month: "short", day: "numeric" })} – ${formatDate(dateKey(days[6]), { month: "short", day: "numeric", year: "numeric" })}` : monthTitle;
  const getDayTasks = (date: string) => filteredTasks.filter((task) => task.dueDate === date);
  const getDaySessions = (date: string) => sessions.filter((session) => session.date === date);

  return <>
    <PageHeading eyebrow="SEE THE WEEK AHEAD" title="Calendar" description="Deadlines and study sessions, all in one view.">
      <button className="button button-secondary" onClick={() => onCreateTask()}><Plus size={16} /> Add task</button><button className="button button-primary" onClick={() => onCreateSession(undefined, selectedDate)}><Clock3 size={16} /> Study session</button>
    </PageHeading>
    <section className="panel calendar-panel">
      <div className="calendar-toolbar"><div className="calendar-month-control"><button className="icon-button" aria-label="Previous period" onClick={() => move(-1)}><ChevronLeft size={18} /></button><strong>{weekTitle}</strong><button className="icon-button" aria-label="Next period" onClick={() => move(1)}><ChevronRight size={18} /></button><button className="button button-quiet button-small" onClick={() => { setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelectedDate(todayKey()); }}>Today</button></div>
        <div className="view-switch" role="group" aria-label="Calendar view"><button className={mode === "month" ? "view-selected" : ""} aria-pressed={mode === "month"} onClick={() => setMode("month")}>Month</button><button className={mode === "week" ? "view-selected" : ""} aria-pressed={mode === "week"} onClick={() => setMode("week")}>Week</button></div>
      </div>
      <div className={`calendar-grid ${mode === "week" ? "calendar-week" : ""}`}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}
        {days.map((date) => {
          const key = dateKey(date);
          const dayTasks = getDayTasks(key);
          const daySessions = getDaySessions(key);
          const inMonth = date.getMonth() === cursor.getMonth();
          return <button key={key} className={`calendar-day ${inMonth || mode === "week" ? "" : "calendar-day-muted"} ${selectedDate === key ? "calendar-day-selected" : ""} ${key === todayKey() ? "calendar-day-today" : ""}`} onClick={() => { setSelectedDate(key); if (mode === "month") setCursor(new Date(date.getFullYear(), date.getMonth(), 1)); }} aria-label={`${new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(date)}${selectedDate === key ? ", selected" : ""}`}>
            <span className="calendar-date-number">{date.getDate()}</span>
            <span className="calendar-events">{dayTasks.slice(0, mode === "week" ? 6 : 2).map((task) => {
              const subject = subjects.find((item) => item.id === task.subjectId);
              return <span key={task.id} className={`calendar-event calendar-task-event ${isOverdue(task) ? "calendar-overdue" : ""}`} style={{ "--event-color": subject?.color ?? "#64748b" } as React.CSSProperties} title={`${task.type}: ${task.title}`} onClick={(event) => { event.stopPropagation(); onOpenTask(task); }}><span className="event-kind-mark">T</span><span>{task.title}</span></span>;
            })}{daySessions.slice(0, mode === "week" ? 6 : 2).map((session) => {
              const subject = subjects.find((item) => item.id === session.subjectId);
              return <span key={session.id} className="calendar-event calendar-session-event" style={{ "--event-color": subject?.color ?? "#64748b" } as React.CSSProperties} title={`Study session, ${session.startTime}`} onClick={(event) => { event.stopPropagation(); onOpenSession(session); }}><span className="event-kind-mark">S</span><span>{session.startTime} {subject?.name ?? "Study session"}</span></span>;
            })}{dayTasks.length + daySessions.length > (mode === "week" ? 6 : 2) && <span className="calendar-more">+{dayTasks.length + daySessions.length - (mode === "week" ? 6 : 2)} more</span>}</span>
          </button>;
        })}
      </div>
      <div className="calendar-legend"><span><i className="legend-task" /> Task deadline</span><span><i className="legend-session" /> Study session</span><span className="legend-hint">Select a day to schedule something</span></div>
    </section>
    <section className="selected-day-bar"><div><strong>{new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(selectedDateObject)}</strong><span>{getDayTasks(selectedDate).length} deadlines · {getDaySessions(selectedDate).length} sessions</span></div><div><button className="button button-quiet button-small" onClick={() => onCreateTask()}><Plus size={14} /> Task</button><button className="button button-quiet button-small" onClick={() => onCreateSession(undefined, selectedDate)}><Plus size={14} /> Session</button></div></section>
  </>;
}

function SubjectsView({ onEdit, onCreate, onOpenTask }: { onEdit: (subject: Subject) => void; onCreate: () => void; onOpenTask: (task: StudyTask) => void }) {
  const { subjects, tasks } = usePlanner();
  return <>
    <PageHeading eyebrow="YOUR CLASSES" title="Subjects" description="Keep your classes and coursework organized in one place.">
      <button className="button button-primary" onClick={onCreate}><Plus size={16} /> Add subject</button>
    </PageHeading>
    {subjects.length ? <section className="subjects-grid">{subjects.map((subject) => {
      const subjectTasks = tasks.filter((task) => task.subjectId === subject.id);
      const complete = subjectTasks.filter((task) => task.status === "done").length;
      const progress = subjectTasks.length ? Math.round(complete / subjectTasks.length * 100) : 0;
      return <article className="panel subject-card" key={subject.id}>
        <div className="subject-card-head"><span className="subject-mark" style={{ backgroundColor: `${subject.color}18`, color: subject.color }}><BookOpen size={20} /></span><button className="icon-button" aria-label={`Edit ${subject.name}`} onClick={() => onEdit(subject)}><MoreHorizontal size={19} /></button></div>
        <h2>{subject.name}</h2><p className="subject-teacher">{subject.teacher || "No teacher added"}</p>
        <div className="subject-progress-label"><span>Coursework progress</span><strong>{progress}%</strong></div><div className="progress-track"><span style={{ width: `${progress}%`, backgroundColor: subject.color }} /></div>
        <div className="subject-card-footer"><span>{complete} of {subjectTasks.length} tasks done</span><button onClick={() => subjectTasks[0] && onOpenTask(subjectTasks[0])} disabled={!subjectTasks.length}>View tasks <ArrowRight size={14} /></button></div>
        {subjectTasks.length > 1 && <div className="subject-task-preview">{subjectTasks.slice(0, 2).map((task) => <button key={task.id} onClick={() => onOpenTask(task)}><span className={`status-dot ${statusClass[task.status]}`} />{task.title}</button>)}</div>}
      </article>;
    })}</section> : <section className="panel"><EmptyState title="No subjects yet" text="Add your first class to start organizing your coursework." action="Add a subject" onAction={onCreate} /></section>}
  </>;
}

function SubjectDialog({ subject, onClose }: { subject?: Subject; onClose: () => void }) {
  const { addSubject, updateSubject, deleteSubject, tasks } = usePlanner();
  const [name, setName] = useState(subject?.name ?? "");
  const [teacher, setTeacher] = useState(subject?.teacher ?? "");
  const [color, setColor] = useState(subject?.color ?? "#5c6ee5");
  const [error, setError] = useState("");
  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) { setError("Enter a subject name."); return; }
    const value = { name: name.trim(), teacher: teacher.trim(), color };
    if (subject) updateSubject({ ...value, id: subject.id });
    else addSubject(value);
    onClose();
  }
  function remove() {
    if (!subject) return;
    const related = tasks.filter((task) => task.subjectId === subject.id).length;
    const warning = related ? `Delete ${subject.name}? This will also delete its ${related} related task${related === 1 ? "" : "s"} and any linked study sessions.` : `Delete ${subject.name}?`;
    if (window.confirm(warning)) { deleteSubject(subject.id); onClose(); }
  }
  return <Modal title={subject ? "Edit subject" : "Add a subject"} onClose={onClose}>
    <form className="task-form" onSubmit={save} noValidate>
      <label className="field"><span>Subject name <b aria-hidden="true">*</b></span><input autoFocus value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="e.g. Chemistry" aria-invalid={Boolean(error)} />{error && <small className="field-error">{error}</small>}</label>
      <label className="field"><span>Teacher (optional)</span><input value={teacher} onChange={(event) => setTeacher(event.target.value)} placeholder="e.g. Ms. Lee" /></label>
      <label className="field"><span>Subject color</span><div className="color-input"><input aria-label="Subject color" type="color" value={color} onChange={(event) => setColor(event.target.value)} /><span>{color.toUpperCase()}</span></div></label>
      <footer className="modal-actions">{subject && <button className="button button-danger-quiet" type="button" onClick={remove}><Trash2 size={15} /> Delete</button>}<span className="actions-spacer" /><button className="button button-secondary" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">{subject ? "Save changes" : "Add subject"}</button></footer>
    </form>
  </Modal>;
}

function SettingsView() {
  const { settings, updateSettings, resetData } = usePlanner();
  const [name, setName] = useState(settings.displayName);
  const [saved, setSaved] = useState(false);
  const [studyMinutes, setStudyMinutes] = useState(settings.studyMinutes);
  const [breakMinutes, setBreakMinutes] = useState(settings.breakMinutes);

  useEffect(() => { setName(settings.displayName); setStudyMinutes(settings.studyMinutes); setBreakMinutes(settings.breakMinutes); }, [settings]);

  function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    updateSettings({ ...settings, displayName: name.trim(), studyMinutes, breakMinutes });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }
  function changeTheme(theme: "light" | "dark") {
    updateSettings({ ...settings, theme });
  }
  return <>
    <PageHeading eyebrow="MAKE IT YOURS" title="Settings" description="A few small preferences to make StudyFlow feel like yours." />
    <div className="settings-layout">
      <form className="panel settings-card" onSubmit={saveProfile}>
        <div className="settings-section-head"><div className="settings-icon"><Settings size={18} /></div><div><h2>Your profile</h2><p>How StudyFlow greets you.</p></div></div>
        <label className="field settings-field"><span>Display name</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required /></label>
        <div className="settings-section-head settings-subhead"><div className="settings-icon"><Timer size={18} /></div><div><h2>Focus timer</h2><p>Choose your focus and break lengths.</p></div></div>
        <div className="settings-inline-fields"><label className="field"><span>Focus minutes</span><input type="number" min="1" max="120" value={studyMinutes} onChange={(event) => setStudyMinutes(Math.min(120, Math.max(1, Number(event.target.value))))} /></label><label className="field"><span>Break minutes</span><input type="number" min="1" max="60" value={breakMinutes} onChange={(event) => setBreakMinutes(Math.min(60, Math.max(1, Number(event.target.value))))} /></label></div>
        <div className="settings-save-row"><span className="saved-message" role="status">{saved ? <><Check size={15} /> Saved</> : " "}</span><button className="button button-primary" type="submit">Save changes</button></div>
      </form>
      <div className="panel settings-card">
        <div className="settings-section-head"><div className="settings-icon">{settings.theme === "light" ? <Sun size={18} /> : <Moon size={18} />}</div><div><h2>Appearance</h2><p>Choose the theme that works for you.</p></div></div>
        <div className="theme-options"><button className={`theme-option ${settings.theme === "light" ? "theme-option-selected" : ""}`} onClick={() => changeTheme("light")} aria-pressed={settings.theme === "light"}><span className="theme-preview theme-preview-light"><i /><i /><i /></span><strong><Sun size={15} /> Light</strong></button><button className={`theme-option ${settings.theme === "dark" ? "theme-option-selected" : ""}`} onClick={() => changeTheme("dark")} aria-pressed={settings.theme === "dark"}><span className="theme-preview theme-preview-dark"><i /><i /><i /></span><strong><Moon size={15} /> Dark</strong></button></div>
        <div className="settings-section-head settings-subhead"><div className="settings-icon settings-icon-muted"><Trash2 size={18} /></div><div><h2>Reset planner data</h2><p>Restore the original demo subjects, tasks, and sessions.</p></div></div>
        <button className="button button-danger-quiet" onClick={() => { if (window.confirm("Reset all StudyFlow data to the original demo? This will remove your current subjects, tasks, sessions, and settings.")) resetData(); }}><Trash2 size={15} /> Reset demo data</button>
        <p className="settings-privacy-note">StudyFlow stores your planner locally in this browser. It does not sync across devices or send notifications.</p>
      </div>
    </div>
  </>;
}

function StudyFlowApp() {
  const [account, setAccount] = useState<LocalAccount | null>(() => getLocalSession());

  function authenticate(nextAccount: LocalAccount, isNew: boolean) {
    if (isNew) {
      const scopedKey = plannerStorageKey(nextAccount.email);
      if (!localStorage.getItem(scopedKey)) {
        const legacyData = localStorage.getItem("studyflow-planner-v1");
        const alreadyMigrated = localStorage.getItem("studyflow-account-data-migrated-v1") === "true";
        if (legacyData && !alreadyMigrated) {
          localStorage.setItem(scopedKey, legacyData);
          localStorage.setItem("studyflow-account-data-migrated-v1", "true");
        } else {
          const initialData = createDemoData();
          initialData.settings.displayName = nextAccount.name;
          savePlannerData(initialData, localStorage, nextAccount.email);
          localStorage.setItem("studyflow-account-data-migrated-v1", "true");
        }
      }
    }
    localStorage.removeItem("studyflow-local-session");
    setLocalSession(nextAccount);
    setAccount(nextAccount);
  }

  function signOut() {
    clearLocalSession();
    setAccount(null);
  }

  return account
    ? <PlannerProvider key={account.email} scope={account.email}><AppShell account={account} onSignOut={signOut} /></PlannerProvider>
    : <LoginPage onAuthenticated={authenticate} />;
}

export default StudyFlowApp;
