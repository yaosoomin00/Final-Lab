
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
  Inbox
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

  const firstName = name.split(" ")[0];

  const initials = name
    .split(" ")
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

  const today = new Date().toLocaleDateString("en-MY", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 18
      ? "Good afternoon"
      : "Good evening";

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
      .subscribe((status) => {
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

  // OPEN ADD TASK MODAL

  function openAddModal() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setModalError("");
    setModalOpen(true);
  }

  // OPEN EDIT TASK MODAL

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
        setMessage("Task created successfully.");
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

  // TOGGLE TASK

  async function handleToggle(task) {
    setBusyId(task.id);
    setError("");

    try {
      await toggleTask(task.id);

      setMessage(
        task.completed
          ? "Task marked as pending."
          : "Great job! Task completed."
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
            <ClipboardCheck size={25} />
          </div>

          <div>
            <h2>studytask.</h2>
            <p>Student workspace</p>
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

          <p className="sidebar-footer">
            SSE3308 · UPM
          </p>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="workspace-main">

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
                Workspace / {
                  NAV_ITEMS.find(i => i.id === page)?.label
                }
              </p>

              <p className="header-date">{today}</p>
            </div>

          </div>

          <button
            className="header-avatar"
            onClick={() => navigate("profile")}
            aria-label="View profile"
          >
            {initials}
          </button>

        </header>

        {message && (
          <div className="workspace-notice notice-success"
               role="status">
            <CircleCheck size={19} />
            {message}
          </div>
        )}

        {error && (
          <div className="workspace-notice notice-error"
               role="alert">
            <AlertCircle size={19} />
            <span>{error}</span>

            <button onClick={() => setError("")}
                    aria-label="Dismiss error">
              <X size={17} />
            </button>
          </div>
        )}

        {/* PROFILE PAGE */}

        {page === "profile" ? (

          <section className="profile-panel">

            <div className="profile-avatar">
              {initials}
            </div>

            <h1>{name}</h1>
            <p>Student account</p>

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

            {/* WELCOME BANNER */}

            {page === "dashboard" && (

              <section className="dashboard-banner">

                <div className="banner-content">

                  <span className="banner-label">
                    YOUR PRODUCTIVITY SPACE
                  </span>

                  <h1>
                    {greeting}, {firstName}!
                  </h1>

                  <p>
                    A little progress each day adds up
                    to big results.
                  </p>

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

                <div className="banner-decoration">
                  <ClipboardCheck size={125} strokeWidth={1} />
                </div>

              </section>

            )}

            {/* STATISTICS */}

            <section className="stats-grid">

              <div className="stat-card">

                <div className="stat-icon stat-total">
                  <ClipboardList size={23} />
                </div>

                <div>
                  <p>Total tasks</p>
                  <h2>{total}</h2>
                  <span>All your activities</span>
                </div>

              </div>

              <div className="stat-card">

                <div className="stat-icon stat-completed">
                  <CircleCheck size={23} />
                </div>

                <div>
                  <p>Completed</p>
                  <h2>{completed}</h2>
                  <span>Successfully finished</span>
                </div>

              </div>

              <div className="stat-card">

                <div className="stat-icon stat-pending">
                  <Clock3 size={23} />
                </div>

                <div>
                  <p>Pending</p>
                  <h2>{pending}</h2>
                  <span>Still in progress</span>
                </div>

              </div>

            </section>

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
                    Manage, track and complete your tasks.
                  </p>
                </div>

                <button
                  className="task-primary-btn"
                  onClick={openAddModal}
                >
                  <Plus size={19} />
                  Add Task
                </button>

              </div>

              {/* SEARCH AND FILTER */}

              <div className="task-toolbar">

                <div className="task-search">
                  <Search size={18} />

                  <input
                    type="search"
                    placeholder="Search your tasks..."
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
                        ? "Your workspace is ready!"
                        : "No matching tasks"}
                    </h3>

                    <p>
                      {tasks.length === 0
                        ? "Create your first task to get started."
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
                          task.completed ? "is-checked" : ""
                        }`}
                        onClick={() => handleToggle(task)}
                        disabled={busyId !== null}
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={
                          `Mark ${task.title} as ${
                            task.completed
                              ? "pending"
                              : "completed"
                          }`
                        }
                      >
                        {task.completed && <Check size={16} />}
                      </button>

                      <div className="task-info">

                        <h3>{task.title}</h3>

                        {task.description && (
                          <p className="task-description">
                            {task.description}
                          </p>
                        )}

                        <div className="task-meta">

                          <span className="task-due">
                            <CalendarDays size={13} />
                            {formatDate(task.due_date)}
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

          </>

        )}

        <footer className="workspace-footer">
          StudyTask © 2026 · SSE3308 Web Application Development
        </footer>

      </main>

      {/* ADD / EDIT MODAL */}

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
                <h2 id="task-modal-title">
                  {editingId ? "Edit task" : "Create new task"}
                </h2>

                <p>
                  Organise your academic activities.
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
              <div className="alert error-alert"
                   role="alert">
                <AlertCircle size={18} />
                {modalError}
              </div>
            )}

            <form
              className="task-form"
              onSubmit={handleSave}
            >

              <label htmlFor="taskTitle">Task title *</label>

              <input
                id="taskTitle"
                placeholder="e.g. Complete web assignment"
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
                placeholder="Add more details about this task..."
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
                      {editingId ? "Save changes" : "Create task"}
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
