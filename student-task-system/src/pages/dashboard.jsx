import { useEffect, useState, useCallback } from "react";

import {
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  ListTodo,
  CircleCheck,
  Clock3,
  UserRound,
  LogOut,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Menu,
  CalendarDays,
  Check,
  LoaderCircle,
  AlertCircle,
  Inbox,
  Sparkles,
  ArrowUpRight,
  BookOpen,
  Target,
  CalendarClock,
  GraduationCap
} from "lucide-react";

import { supabase } from "../supabase";


import {
  getTasks,
  createTask,
  updateTask,
  toggleTask,
  deleteTask
} from "../taskService";

const EMPTY_FORM = {
  title: "",
  description: "",
  priority: "medium",
  due_date: ""
};

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "tasks", label: "My Tasks", icon: ListTodo },
  { id: "completed", label: "Completed", icon: CircleCheck },
  { id: "pending", label: "Pending", icon: Clock3 },
  { id: "profile", label: "Profile", icon: UserRound }
];

export default function Dashboard({ user }) {
  const [tasks, setTasks] = useState([]);
  const [page, setPage] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [message, setMessage] = useState("");

  const name =
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Student";

  const firstName = name.trim().split(/\s+/)[0];

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0])
    .join("")
    .toUpperCase();

  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;

  const progress = total
    ? Math.round((completed / total) * 100)
    : 0;

  const now = new Date();

  const today = now.toLocaleDateString("en-MY", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const todayKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  const hour = now.getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 18
      ? "Good afternoon"
      : "Good evening";

  const upcomingTasks = tasks
    .filter(task =>
      !task.completed &&
      task.due_date &&
      task.due_date >= todayKey
    )
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 3);

  const overdueCount = tasks.filter(
    task =>
      !task.completed &&
      task.due_date &&
      task.due_date < todayKey
  ).length;

  // LOAD TASKS

  const loadTasks = useCallback(async () => {
    try {
      const data = await getTasks(user.id);
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  // REALTIME SUBSCRIPTION

  useEffect(() => {
    loadTasks();

    const channel = supabase
      .channel(`tasks-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks"
        },
        () => {
          loadTasks();
        }
      )
      .subscribe(status => {
        if (status === "SUBSCRIBED") {
          loadTasks();
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user.id, loadTasks]);

  // SUCCESS MESSAGE

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      setMessage("");
    }, 3500);

    return () => clearTimeout(timer);
  }, [message]);

  // NAVIGATION

  function navigate(nextPage) {
    setPage(nextPage);
    setFilter("all");
    setSearch("");
    setSidebarOpen(false);
  }

  // ADD TASK

  function openAddModal() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setModalError("");
    setModalOpen(true);
  }

  // EDIT TASK

  function openEditModal(task) {
    setEditingId(task.id);

    setForm({
      title: task.title,
      description: task.description || "",
      priority: task.priority || "medium",
      due_date: task.due_date || ""
    });

    setModalError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setModalError("");
  }

  // SAVE TASK

  async function handleSave(e) {
    e.preventDefault();
    setModalError("");

    if (!form.title.trim()) {
      setModalError("Please enter a task title.");
      return;
    }

    setSaving(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      due_date: form.due_date || null
    };

    try {
      if (editingId) {
        await updateTask(editingId, payload);
        setMessage("Task updated successfully.");
      } else {
        await createTask(payload);
        setMessage("Your new task is ready!");
      }

      setModalOpen(false);
      setForm({ ...EMPTY_FORM });

      await loadTasks();
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // COMPLETE OR UNCOMPLETE TASK

  async function handleToggle(task) {
    setBusyId(task.id);
    setError("");

    try {
      await toggleTask(task.id);

      setMessage(
        task.completed
          ? "Task marked as pending."
          : "Great work! One step closer to your goals."
      );

      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  // DELETE TASK

  async function handleDelete(task) {
    const confirmed = window.confirm(
      `Delete "${task.title}"?`
    );

    if (!confirmed) return;

    setBusyId(task.id);
    setError("");

    try {
      await deleteTask(task.id);
      setMessage("Task deleted successfully.");

      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  // LOGOUT

  async function handleLogout() {
    setError("");

    const { error } = await supabase.auth.signOut({
      scope: "local"
    });

    if (error) {
      setError(error.message);
    }
  }

  // FILTER TASKS

  const visibleTasks = tasks.filter(task => {
    if (page === "completed" && !task.completed) {
      return false;
    }

    if (page === "pending" && task.completed) {
      return false;
    }

    if (filter === "completed" && !task.completed) {
      return false;
    }

    if (filter === "pending" && task.completed) {
      return false;
    }

    if (
      ["low", "medium", "high"].includes(filter) &&
      task.priority !== filter
    ) {
      return false;
    }

    const keyword = search.trim().toLowerCase();

    return (
      task.title.toLowerCase().includes(keyword) ||
      (task.description || "")
        .toLowerCase()
        .includes(keyword)
    );
  });

  function formatDate(value) {
    if (!value) return "No due date";

    return new Date(`${value}T00:00:00`)
      .toLocaleDateString("en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
  }

  function getDeadlineLabel(task) {
    if (!task.due_date) return "No due date";

    if (task.due_date === todayKey) {
      return "Due today";
    }

    if (!task.completed && task.due_date < todayKey) {
      return `Overdue · ${formatDate(task.due_date)}`;
    }

    return formatDate(task.due_date);
  }

  const statistics = [
    {
      label: "Total tasks",
      value: total,
      description: "Your study activities",
      icon: ClipboardList,
      style: "stat-total",
      target: "tasks"
    },
    {
      label: "Completed",
      value: completed,
      description: "Small wins matter",
      icon: CircleCheck,
      style: "stat-completed",
      target: "completed"
    },
    {
      label: "Pending",
      value: pending,
      description: "You've got this",
      icon: Clock3,
      style: "stat-pending",
      target: "pending"
    }
  ];

  return (
    <div className="workspace">

      {/* MOBILE OVERLAY */}

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`workspace-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >

        <div className="sidebar-brand">

          <div className="sidebar-logo">
            <GraduationCap size={26} />
          </div>

          <div>
            <h2>studytask.</h2>
            <p>Your personal study space</p>
          </div>

        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav className="sidebar-nav">

          {NAV_ITEMS.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`nav-item ${
                  page === item.id ? "nav-active" : ""
                }`}
                onClick={() => navigate(item.id)}
                aria-current={
                  page === item.id ? "page" : undefined
                }
              >
                <Icon size={19} />

                <span>{item.label}</span>

                {item.id === "pending" && (
                  <span className="nav-count">
                    {pending}
                  </span>
                )}

              </button>
            );
          })}

        </nav>

        <div className="sidebar-bottom">

          {/* STUDY REMINDER */}

          <div className="study-reminder">


            <h4>One step at a time.</h4>

            <p>
              Progress is progress, no matter how small.
            </p>

          </div>

          <div className="sidebar-student">

            <div className="sidebar-avatar">
              {initials}
            </div>

            <div>
              <strong>{name}</strong>
              <p>Student account</p>
            </div>

          </div>

          <button
            className="nav-item sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="workspace-main">

        {/* HEADER */}

        <header className="workspace-header">

          <div className="header-left">

            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={24} />
            </button>

            <div>

              <p className="breadcrumb">
                MY STUDY SPACE
              </p>

              <h2 className="workspace-page-title">
                {NAV_ITEMS.find(i => i.id === page)?.label}
              </h2>

            </div>

          </div>

          <div className="modern-header-actions">

            <div className="modern-date">

              <CalendarDays size={17} />

              <span>{today}</span>

            </div>

            <button
              className="header-avatar"
              onClick={() => navigate("profile")}
              aria-label="View profile"
            >
              {initials}
            </button>

          </div>

        </header>

        {/* NOTIFICATIONS */}

        {message && (
          <div
            className="workspace-notice notice-success"
            role="status"
          >
            <CircleCheck size={19} />
            {message}
          </div>
        )}

        {error && (
          <div
            className="workspace-notice notice-error"
            role="alert"
          >
            <AlertCircle size={19} />

            <span>{error}</span>

            <button
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>

          </div>
        )}

        {/* PROFILE PAGE */}

        {page === "profile" ? (

          <section className="profile-panel">

            <div className="profile-cover" />

            <div className="profile-avatar">
              {initials}
            </div>

            <h1>{name}</h1>
            <p>Your personal student workspace</p>

            <div className="profile-details">

              <label>Full name</label>
              <strong>{name}</strong>

              <label>Email address</label>
              <strong>{user.email}</strong>

              <label>Account status</label>

              <strong className="profile-verified">
                Authenticated
              </strong>

            </div>

            <button
              className="task-primary-btn"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              Sign out
            </button>

          </section>

        ) : (

          <>

            {/* WELCOME SECTION */}

            {page === "dashboard" && (

              <section className="dashboard-banner modern-banner">

                <div className="banner-content">

                  <span className="banner-label">
                  
                    MAKE TODAY COUNT
                  </span>

                  <h1>
                    {greeting}, {firstName}!
                  </h1>

                  <p>
                    A fresh day to learn, grow and get things done.
                    Let's make your study goals happen.
                  </p>

                  <button
                    className="banner-add-btn"
                    onClick={openAddModal}
                  >
                    <Plus size={18} />
                    Plan a new task
                  </button>

                  <div className="progress-heading">

                    <span>Overall task progress</span>

                    <strong>{progress}%</strong>

                  </div>

                  <div
                    className="task-progress-track"
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Task completion"
                  >
                    <div
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <p className="progress-caption">
                    {completed} of {total} tasks completed
                  </p>

                </div>

                {/* CIRCULAR PROGRESS */}

                <div className="modern-progress-area">

                  <div className="progress-orbit">

                    <div
                      className="modern-progress-ring"
                      style={{
                        background: `conic-gradient(
                          #9678cb ${progress}%,
                          #ffffff90 ${progress}%
                        )`
                      }}
                    >

                      <div className="progress-ring-inner">

                        <Target size={23} />

                        <strong>{progress}%</strong>

                        <span>Completed</span>

                      </div>

                    </div>

              

                  </div>

                </div>

              </section>

            )}

            {/* STUDY OVERVIEW */}

            <div className="overview-heading">

              <div>
                <h2>Study overview</h2>
                <p>Keep track of your academic progress.</p>
              </div>

              <span className="overview-label">
                <Target size={14} />
                Your progress
              </span>

            </div>

            {/* STATISTICS */}

            <section className="stats-grid">

              {statistics.map(stat => {
                const Icon = stat.icon;

                return (
                  <button
                    key={stat.label}
                    className="stat-card modern-stat-card"
                    onClick={() => navigate(stat.target)}
                  >

                    <div className="modern-stat-top">

                      <div
                        className={`stat-icon ${stat.style}`}
                      >
                        <Icon size={23} />
                      </div>

                      <ArrowUpRight
                        size={19}
                        className="stat-arrow"
                      />

                    </div>

                    <div className="modern-stat-content">

                      <p>{stat.label}</p>

                      <h2>{stat.value}</h2>

                      <span>{stat.description}</span>

                    </div>

                  </button>
                );
              })}

            </section>

            {/* TASKS AND DEADLINES */}

            <div
              className={`modern-dashboard-grid ${
                page !== "dashboard"
                  ? "single-column"
                  : ""
              }`}
            >

              {/* TASK SECTION */}

              <section className="task-section">

                <div className="task-section-header">

                  <div>

                    <h2>
                      {page === "completed"
                        ? "Completed Tasks"
                        : page === "pending"
                        ? "Pending Tasks"
                        : "My Tasks"}
                    </h2>

                    <p>
                      Organise your day, one task at a time.
                    </p>

                  </div>

                  <button
                    className="task-primary-btn"
                    onClick={openAddModal}
                  >
                    <Plus size={18} />
                    Add Task
                  </button>

                </div>

                {/* SEARCH AND FILTER */}

                <div className="task-toolbar">

                  <div className="task-search">

                    <Search size={18} />

                    <input
                      type="search"
                      placeholder="Find a task..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      aria-label="Search tasks"
                    />

                  </div>

                  <select
                    className="task-filter"
                    value={filter}
                    onChange={e => setFilter(e.target.value)}
                    aria-label="Filter tasks"
                  >
                    <option value="all">All tasks</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="high">High priority</option>
                    <option value="medium">Medium priority</option>
                    <option value="low">Low priority</option>
                  </select>

                </div>

                {/* TASK LIST */}

                <div className="task-list">

                  {loading ? (

                    <div className="empty-state">

                      <LoaderCircle
                        className="spinner"
                        size={32}
                      />

                      <p>Loading your tasks...</p>

                    </div>

                  ) : visibleTasks.length === 0 ? (

                    <div className="empty-state">

                      <div className="empty-icon">
                        <Inbox size={36} />
                      </div>

                      <h3>
                        {tasks.length === 0
                          ? "A fresh start awaits!"
                          : "No matching tasks"}
                      </h3>

                      <p>
                        {tasks.length === 0
                          ? "Create your first task and start working towards your goals."
                          : "Try changing your search or filter."}
                      </p>

                      {tasks.length === 0 && (

                        <button
                          className="task-primary-btn"
                          onClick={openAddModal}
                        >
                          <Plus size={17} />
                          Create first task
                        </button>

                      )}

                    </div>

                  ) : (

                    visibleTasks.map(task => (

                      <article
                        key={task.id}
                        className={`task-row ${
                          task.completed
                            ? "task-completed"
                            : ""
                        }`}
                      >

                        <button
                          className={`task-checkbox ${
                            task.completed
                              ? "is-checked"
                              : ""
                          }`}
                          onClick={() => handleToggle(task)}
                          disabled={busyId !== null}
                          role="checkbox"
                          aria-checked={task.completed}
                          aria-label={`Mark ${task.title} as ${
                            task.completed
                              ? "pending"
                              : "completed"
                          }`}
                        >

                          {busyId === task.id ? (

                            <LoaderCircle
                              className="spinner"
                              size={14}
                            />

                          ) : task.completed ? (

                            <Check size={16} />

                          ) : null}

                        </button>

                        <div className="task-info">

                          <h3>{task.title}</h3>

                          {task.description && (

                            <p className="task-description">
                              {task.description}
                            </p>

                          )}

                          <div className="task-meta">

                            <span
                              className={`task-due ${
                                !task.completed &&
                                task.due_date &&
                                task.due_date < todayKey
                                  ? "task-overdue"
                                  : ""
                              }`}
                            >
                              <CalendarDays size={13} />

                              {getDeadlineLabel(task)}

                            </span>

                            <span
                              className={`priority-tag priority-${task.priority}`}
                            >
                              {task.priority} priority
                            </span>

                          </div>

                        </div>

                        <div className="task-actions">

                          <button
                            className="task-icon-btn"
                            onClick={() => openEditModal(task)}
                            disabled={busyId !== null}
                            aria-label={`Edit ${task.title}`}
                            title="Edit task"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            className="task-icon-btn delete-btn"
                            onClick={() => handleDelete(task)}
                            disabled={busyId !== null}
                            aria-label={`Delete ${task.title}`}
                            title="Delete task"
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>

                      </article>

                    ))

                  )}

                </div>

                <div className="task-list-footer">
                  Showing {visibleTasks.length} of {total} tasks
                </div>

              </section>

              {/* RIGHT SIDE PANEL */}

              {page === "dashboard" && (

                <aside className="dashboard-right-panel">

                  {/* UPCOMING DEADLINES */}

                  <section className="deadline-panel">

                    <div className="deadline-heading">

                      <div className="deadline-heading-icon">
                        <CalendarClock size={22} />
                      </div>

                      <div>
                        <h3>Coming up</h3>
                        <p>Upcoming deadlines</p>
                      </div>

                    </div>

                    {loading ? (

                      <p className="deadline-empty">
                        Loading deadlines...
                      </p>

                    ) : upcomingTasks.length === 0 ? (

                      <div className="deadline-empty">

                        <CalendarDays size={30} />

                        <strong>You're all clear!</strong>

                        <p>No upcoming deadlines.</p>

                      </div>

                    ) : (

                      <div className="deadline-list">

                        {upcomingTasks.map(task => (

                          <button
                            key={task.id}
                            className="deadline-item"
                            onClick={() => openEditModal(task)}
                            disabled={busyId !== null}
                          >

                            <div className="deadline-date-box">

                              <strong>
                                {new Date(
                                  `${task.due_date}T00:00:00`
                                ).getDate()}
                              </strong>

                              <span>
                                {new Date(
                                  `${task.due_date}T00:00:00`
                                ).toLocaleDateString("en-MY", {
                                  month: "short"
                                })}
                              </span>

                            </div>

                            <div className="deadline-item-info">

                              <h4>{task.title}</h4>

                              <p>
                                {task.priority} priority
                              </p>

                            </div>

                            <ArrowUpRight size={15} />

                          </button>

                        ))}

                      </div>

                    )}

                    {overdueCount > 0 && (

                      <button
                        className="overdue-notice"
                        onClick={() => navigate("pending")}
                      >
                        <AlertCircle size={16} />

                        {overdueCount} overdue {
                          overdueCount === 1 ? "task" : "tasks"
                        }

                      </button>

                    )}

                    <button
                      className="deadline-view-btn"
                      onClick={() => navigate("pending")}
                    >
                      View pending tasks
                      <ArrowUpRight size={15} />
                    </button>

                  </section>

                  {/* MOTIVATION CARD */}

                  <section className="motivation-panel">

                

                    <span>A LITTLE REMINDER</span>

                    <h3>
                      Small steps,
                      <br />
                      big dreams.
                    </h3>

                    <p>
                      You don't have to do everything at once.
                      Just keep moving forward.
                    </p>

                    <div className="motivation-decoration">
                      <BookOpen size={85} strokeWidth={1} />
                    </div>

                  </section>

                </aside>

              )}

            </div>

          </>

        )}

        <footer className="workspace-footer">
          StudyTask © 2026 ·
        </footer>

      </main>

      {/* ADD AND EDIT TASK MODAL */}

      {modalOpen && (

        <div
          className="task-modal-overlay"
          onClick={closeModal}
        >

          <section
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
            onClick={e => e.stopPropagation()}
          >

            <div className="modal-header">

              <div>

                <div className="modern-modal-icon">

                  {editingId ? (
                    <Pencil size={24} />
                  ) : (
                    <ClipboardCheck size={24} />
                  )}

                </div>

                <h2 id="task-modal-title">

                  {editingId
                    ? "Edit your task"
                    : "Plan something new"}

                </h2>

                <p>
                  Turn your study goals into small,
                  achievable steps.
                </p>

              </div>

              <button
                className="task-icon-btn"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close dialog"
              >
                <X size={22} />
              </button>

            </div>

            {modalError && (

              <div
                className="alert error-alert"
                role="alert"
              >
                <AlertCircle size={18} />
                {modalError}
              </div>

            )}

            <form
              className="task-form"
              onSubmit={handleSave}
            >

              <label htmlFor="taskTitle">
                Task title *
              </label>

              <input
                id="taskTitle"
                placeholder="e.g. WEB - ASSIGNMENT WEEK 9"
                value={form.title}
                onChange={e =>
                  setForm({
                    ...form,
                    title: e.target.value
                  })
                }
                maxLength={100}
                autoFocus
                required
              />

              <label htmlFor="taskDescription">
                Description
              </label>

              <textarea
                id="taskDescription"
                placeholder="What do you need to work on?"
                rows={4}
                maxLength={1000}
                value={form.description}
                onChange={e =>
                  setForm({
                    ...form,
                    description: e.target.value
                  })
                }
              />

              <div className="modal-form-grid">

                <div>

                  <label htmlFor="taskPriority">
                    Priority
                  </label>

                  <select
                    id="taskPriority"
                    value={form.priority}
                    onChange={e =>
                      setForm({
                        ...form,
                        priority: e.target.value
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>

                </div>

                <div>

                  <label htmlFor="taskDueDate">
                    Due date
                  </label>

                  <input
                    id="taskDueDate"
                    type="date"
                    value={form.due_date}
                    onChange={e =>
                      setForm({
                        ...form,
                        due_date: e.target.value
                      })
                    }
                  />

                </div>

              </div>

              <div className="modal-buttons">

                <button
                  type="button"
                  className="task-secondary-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="task-primary-btn"
                  disabled={saving}
                >

                  {saving ? (

                    <>
                      <LoaderCircle
                        className="spinner"
                        size={17}
                      />
                      Saving...
                    </>

                  ) : (

                    <>
                      <Check size={17} />

                      {editingId
                        ? "Save changes"
                        : "Create task"}
                    </>

                  )}

                </button>

              </div>

            </form>

          </section>

        </div>

      )}

    </div>
  );
}