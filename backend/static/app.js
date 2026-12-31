/* ==========================================================================
   DayFlow AI — Commercial SaaS Frontend Logic (Version 6.0 Time-Sorted & Sync Engine)
   Features: Chronological 24-Hour Time Sorting, Synchronized Sidebar Task Counts,
             Unified LocalStorage Engine, Multi-Step Undo Stack (10 steps),
             Multi-Tab Storage Synchronization, Safe Storage Quota Pruner,
             Deterministic Time Conflict Engine, Conversational AI Assistant,
             Confidence Gating, Planner Memory Sync, Suggestion Chips, SSE Streaming
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // 1. DOM Element Selectors & Aliases
  const form = document.getElementById("scheduleForm") || document.getElementById("planner-form");
  const tasksInput = document.getElementById("tasksInput") || document.getElementById("task_input");
  const generateBtn = document.getElementById("generateBtn") || document.getElementById("submit-btn");
  const cancelStreamBtn = document.getElementById("cancelStreamBtn");
  const clearBtn = document.getElementById("clearBtn");
  const copyBtn = document.getElementById("copyBtn");
  const gcalBtn = document.getElementById("gcalBtn");
  const icalBtn = document.getElementById("icalBtn");
  const voiceBtn = document.getElementById("voiceBtn");
  const voiceText = document.getElementById("voiceText");

  const primaryTimelineDiv = document.getElementById("timeline");
  const outputDiv = document.getElementById("schedule-output") || primaryTimelineDiv;
  const filterBar = document.getElementById("filterBar");
  const skeletonLoader = document.getElementById("skeletonLoader");
  const streamProgressBadge = document.getElementById("streamProgressBadge");
  const dashboardSection = document.getElementById("dashboard-section");
  const postGenSection = document.getElementById("postGenSection");

  // KPI Dashboard Metric Elements
  const kpiTasksValue = document.getElementById("kpiTasksValue");
  const kpiTasksSub = document.getElementById("kpiTasksSub");
  const kpiScoreValue = document.getElementById("kpiScoreValue");
  const kpiScoreSub = document.getElementById("kpiScoreSub");
  const kpiHoursValue = document.getElementById("kpiHoursValue");
  const kpiFocusValue = document.getElementById("kpiFocusValue");
  const kpiBreakValue = document.getElementById("kpiBreakValue");

  // Header, Help, Theme & Onboarding Elements
  const helpBtn = document.getElementById("helpBtn");
  const shortcutsModal = document.getElementById("shortcutsModal");
  const closeShortcutsModal = document.getElementById("closeShortcutsModal");
  const onboardingBanner = document.getElementById("onboardingBanner");
  const dismissOnboardingBtn = document.getElementById("dismissOnboardingBtn");
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const themeMoonIcon = document.getElementById("themeMoonIcon");
  const themeSunIcon = document.getElementById("themeSunIcon");
  const toastContainer = document.getElementById("toast-container");
  const templateChips = document.querySelectorAll(".chip-btn");

  // Sidebar & Multi-Day Navigation Elements
  const navItemToday = document.getElementById("navItemToday");
  const navItemTomorrow = document.getElementById("navItemTomorrow");
  const todayNavDate = document.getElementById("todayNavDate");
  const tomorrowNavDate = document.getElementById("tomorrowNavDate");
  const todayTaskBadge = document.getElementById("todayTaskBadge");
  const tomorrowTaskBadge = document.getElementById("tomorrowTaskBadge");
  const upcomingDatesList = document.getElementById("upcomingDatesList");
  const newDayBtn = document.getElementById("newDayBtn");

  const activeDateTitle = document.getElementById("activeDateTitle");
  const activeDateBadge = document.getElementById("activeDateBadge");
  const openAddTaskBtn = document.getElementById("openAddTaskBtn");

  // Conversational AI Chat Panel Elements
  const chatThread = document.getElementById("chatThread");
  const chatInputText = document.getElementById("chatInputText");
  const sendChatBtn = document.getElementById("sendChatBtn");
  const chatVoiceBtn = document.getElementById("chatVoiceBtn");
  const clearChatBtn = document.getElementById("clearChatBtn");
  const chatSuggestionsContainer = document.getElementById("chatSuggestionsContainer");

  // Modals Elements
  const taskModal = document.getElementById("taskModal");
  const closeTaskModalBtn = document.getElementById("closeTaskModalBtn");
  const cancelTaskModalBtn = document.getElementById("cancelTaskModalBtn");
  const taskForm = document.getElementById("taskForm");
  const taskModalTitle = document.getElementById("taskModalTitle");
  const modalTaskId = document.getElementById("modalTaskId");
  const modalTaskText = document.getElementById("modalTaskText");
  const modalTime = document.getElementById("modalTime");
  const modalCategory = document.getElementById("modalCategory");
  const modalPriority = document.getElementById("modalPriority");
  const modalEnergy = document.getElementById("modalEnergy");
  const modalDuration = document.getElementById("modalDuration");
  const modalSubtasks = document.getElementById("modalSubtasks");

  const newDayModal = document.getElementById("newDayModal");
  const closeNewDayModalBtn = document.getElementById("closeNewDayModalBtn");
  const cancelNewDayModalBtn = document.getElementById("cancelNewDayModalBtn");
  const newDayForm = document.getElementById("newDayForm");
  const newDayPicker = document.getElementById("newDayPicker");

  // State Management
  let currentSelectedDate = getTodayStr();
  let currentPlanData = [];
  let activeAbortController = null;

  // Multi-Step Undo Stack (Max 10 history levels)
  const undoStack = [];
  const MAX_UNDO_DEPTH = 10;

  function pushUndoSnapshot() {
    try {
      const currentPlanner = getPlannerStorage();
      undoStack.push(JSON.parse(JSON.stringify(currentPlanner)));
      if (undoStack.length > MAX_UNDO_DEPTH) {
        undoStack.shift();
      }
    } catch (e) {}
  }

  // ==========================================
  // Date Helpers
  // ==========================================
  function getTodayStr() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function getTomorrowStr() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const dd = String(tomorrow.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  function formatNavDateSub(dateStr) {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  // ==========================================
  // Time Parsing & Chronological Sorting Engine
  // ==========================================
  function parseTimeToMinutes(timeStr) {
    if (!timeStr) return null;
    const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!match) return null;
    let hrs = parseInt(match[1], 10);
    const mins = parseInt(match[2], 10);
    const ampm = match[3];
    if (ampm) {
      if (ampm.toUpperCase() === "PM" && hrs < 12) hrs += 12;
      if (ampm.toUpperCase() === "AM" && hrs === 12) hrs = 0;
    }
    return hrs * 60 + mins;
  }

  function parseDurationMinutes(durStr) {
    if (!durStr) return 45;
    const match = durStr.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 45;
  }

  function sortPlanChronologically(planArray) {
    if (!Array.isArray(planArray)) return [];
    return planArray.sort((a, b) => {
      const minA = parseTimeToMinutes(a.time);
      const minB = parseTimeToMinutes(b.time);
      if (minA === null && minB === null) return 0;
      if (minA === null) return 1;
      if (minB === null) return -1;
      return minA - minB;
    });
  }

  // ==========================================
  // Task Schema & Unique ID Generator
  // ==========================================
  function generateTaskId() {
    return "task_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9);
  }

  function normalizeTask(item) {
    const nowIso = new Date().toISOString();
    return {
      id: item.id || generateTaskId(),
      task: item.task || "",
      time: item.time || "09:00 AM",
      category: (item.category || "personal").toLowerCase(),
      priority: (item.priority || "medium").toLowerCase(),
      energy_level: (item.energy_level || "medium").toLowerCase(),
      duration: item.duration || "45 mins",
      suggested_break: item.suggested_break || "5 min break",
      subtasks: Array.isArray(item.subtasks) ? item.subtasks : ["Review requirements", "Focus execution", "Verify output"],
      subtaskStates: item.subtaskStates || {},
      completed: Boolean(item.completed),
      completedAt: item.completedAt || null,
      createdAt: item.createdAt || nowIso,
      updatedAt: item.updatedAt || nowIso,
      source: item.source || "ai",
      calendarEventId: item.calendarEventId || null,
      recurring: item.recurring || false,
    };
  }

  // ==========================================
  // Unified LocalStorage Engine (`dayflow_planner`) with Quota Safety
  // ==========================================
  function getPlannerStorage() {
    try {
      const dataStr = localStorage.getItem("dayflow_planner");
      return dataStr ? JSON.parse(dataStr) : {};
    } catch (err) {
      console.error("Error reading dayflow_planner storage:", err);
      return {};
    }
  }

  function savePlannerStorage(plannerObj) {
    try {
      localStorage.setItem("dayflow_planner", JSON.stringify(plannerObj));
    } catch (err) {
      console.warn("Storage quota hit, attempting auto-prune of chat history >30 days...", err);
      try {
        const now = new Date();
        Object.keys(plannerObj).forEach((dKey) => {
          if (dKey !== "memory") {
            const d = new Date(dKey);
            if (!isNaN(d.getTime()) && (now - d) / (1000 * 3600 * 24) > 30) {
              if (plannerObj[dKey].chat_history) {
                plannerObj[dKey].chat_history = [];
              }
            }
          }
        });
        localStorage.setItem("dayflow_planner", JSON.stringify(plannerObj));
      } catch (e) {
        console.error("Quota exceeded despite pruning:", e);
      }
    }
  }

  // Multi-Tab LocalStorage Listener
  window.addEventListener("storage", (e) => {
    if (e.key === "dayflow_planner") {
      updateSidebarCounts();
      const dayData = getDayData(currentSelectedDate);
      currentPlanData = dayData.plan;
      renderTimelineCards(currentPlanData);
      renderChatThread(currentSelectedDate);
    }
  });

  function migrateLegacyStorage() {
    try {
      const planner = getPlannerStorage();
      const legacyPlan = localStorage.getItem("currentPlan");
      const legacyTasks = localStorage.getItem("currentTasks");
      const todayStr = getTodayStr();

      if (legacyPlan && (!planner[todayStr] || !planner[todayStr].plan.length)) {
        const parsed = JSON.parse(legacyPlan);
        if (Array.isArray(parsed) && parsed.length > 0) {
          planner[todayStr] = {
            prompt: legacyTasks || "",
            plan: sortPlanChronologically(parsed.map(normalizeTask)),
            chat_history: [],
            updatedAt: new Date().toISOString(),
          };
        }
      }

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("dayflow_schedule_")) {
          const datePart = key.replace("dayflow_schedule_", "");
          if (datePart && !planner[datePart]) {
            try {
              const planArr = JSON.parse(localStorage.getItem(key));
              if (Array.isArray(planArr)) {
                planner[datePart] = {
                  prompt: "",
                  plan: sortPlanChronologically(planArr.map(normalizeTask)),
                  chat_history: [],
                  updatedAt: new Date().toISOString(),
                };
              }
            } catch (e) {}
          }
        }
      }

      savePlannerStorage(planner);
      updateSidebarCounts();
    } catch (err) {
      console.error("Error in legacy storage migration:", err);
    }
  }

  function getDayData(dateStr) {
    const planner = getPlannerStorage();
    if (planner[dateStr] && Array.isArray(planner[dateStr].plan)) {
      return {
        prompt: planner[dateStr].prompt || "",
        plan: sortPlanChronologically(planner[dateStr].plan.map(normalizeTask)),
        chat_history: Array.isArray(planner[dateStr].chat_history) ? planner[dateStr].chat_history : [],
      };
    }
    return { prompt: "", plan: [], chat_history: [] };
  }

  function saveDaySchedule(dateStr, planArray, promptText) {
    const planner = getPlannerStorage();
    const sortedPlan = sortPlanChronologically((planArray || []).map(normalizeTask));

    planner[dateStr] = {
      prompt: promptText !== undefined ? promptText : (planner[dateStr]?.prompt || ""),
      plan: sortedPlan,
      chat_history: planner[dateStr]?.chat_history || [],
      updatedAt: new Date().toISOString(),
    };

    savePlannerStorage(planner);
    updateSidebarCounts();
    return sortedPlan;
  }

  function getPlannerMemory() {
    const planner = getPlannerStorage();
    return planner.memory || {};
  }

  function savePlannerMemory(memoryObj) {
    const planner = getPlannerStorage();
    planner.memory = { ...planner.memory, ...memoryObj };
    savePlannerStorage(planner);
  }

  function getChatHistory(dateStr) {
    const dayData = getDayData(dateStr);
    return dayData.chat_history || [];
  }

  function saveChatHistory(dateStr, historyArr) {
    const planner = getPlannerStorage();
    if (!planner[dateStr]) {
      planner[dateStr] = { prompt: "", plan: [], chat_history: [], updatedAt: new Date().toISOString() };
    }
    planner[dateStr].chat_history = historyArr;
    planner[dateStr].updatedAt = new Date().toISOString();
    savePlannerStorage(planner);
  }

  // ==========================================
  // Generic ID-Based Mutation APIs & Atomic Batch Engine
  // ==========================================
  window.dayflowAPI = {
    getSchedule: (dateStr = currentSelectedDate) => getDayData(dateStr),

    executeActions: (actionsArray, targetDateStr = currentSelectedDate) => {
      if (!Array.isArray(actionsArray) || actionsArray.length === 0) return false;
      pushUndoSnapshot(); // Save multi-step undo snapshot

      const planner = getPlannerStorage();
      let appliedCount = 0;

      actionsArray.forEach((mod) => {
        const action = (mod.action || "").toLowerCase();
        const targetId = mod.id || mod.taskId || mod.task_id;
        const targetName = (mod.task || mod.task_name || "").toLowerCase().trim();
        const targetDateProp = mod.targetDate || mod.target_date || mod.date;
        const isMoveAction = action === "move" || Boolean(targetDateProp && (action === "update" || !action));
        const isDeleteAction = action === "delete" || action === "remove" || action === "cancel" || action === "delete_task";

        function findTaskIndex(planArr) {
          if (!Array.isArray(planArr)) return -1;
          let idx = targetId ? planArr.findIndex((t) => String(t.id) === String(targetId)) : -1;

          // Fallback 1: Direct substring check
          if (idx === -1 && targetName) {
            idx = planArr.findIndex((t) => (t.task || "").toLowerCase().trim().includes(targetName));
          }

          // Fallback 2: Reverse substring check (e.g. "stretch" inside "Morning stretch")
          if (idx === -1 && targetName) {
            idx = planArr.findIndex((t) => targetName.includes((t.task || "").toLowerCase().trim()));
          }

          // Fallback 3: First word match (e.g. "morning" matching "Morning stretch")
          if (idx === -1 && targetName) {
            const firstWord = targetName.split(" ")[0];
            if (firstWord && firstWord.length > 2) {
              idx = planArr.findIndex((t) => (t.task || "").toLowerCase().includes(firstWord));
            }
          }
          return idx;
        }

        // 1. DELETE TASK (action="delete" | "remove" | "cancel" | "delete_task")
        if (isDeleteAction && (targetId || targetName)) {
          Object.keys(planner).forEach((dStr) => {
            if (planner[dStr] && Array.isArray(planner[dStr].plan)) {
              const plan = planner[dStr].plan;
              console.log("Deleting task payload:", mod, "Current plan items:", plan);

              const idx = findTaskIndex(plan);
              if (idx !== -1) {
                plan.splice(idx, 1);
                planner[dStr].updatedAt = new Date().toISOString();
                appliedCount++;
              } else {
                console.warn("Could not find task to delete for payload:", mod);
              }
            }
          });
        }

        // 2. MOVE TASK (action="move" or presence of targetDate/date)
        else if (isMoveAction && (targetId || targetName)) {
          let targetKey = targetDateProp;
          if (!targetKey || String(targetKey).toLowerCase() === "tomorrow") {
            targetKey = getTomorrowStr();
          } else if (String(targetKey).toLowerCase() === "today") {
            targetKey = getTodayStr();
          }

          let movedTask = null;

          Object.keys(planner).forEach((dStr) => {
            if (planner[dStr] && Array.isArray(planner[dStr].plan)) {
              const idx = findTaskIndex(planner[dStr].plan);
              if (idx !== -1) {
                [movedTask] = planner[dStr].plan.splice(idx, 1);
                planner[dStr].updatedAt = new Date().toISOString();
              }
            }
          });


          if (!movedTask && targetName) {
            movedTask = { task: mod.task || mod.task_name, time: mod.time || "09:00 AM" };
          }

          if (movedTask) {
            if (mod.updates) {
              movedTask = { ...movedTask, ...mod.updates };
            }
            if (mod.time) movedTask.time = mod.time;
            if (mod.task || mod.task_name) movedTask.task = mod.task || mod.task_name;

            movedTask.updatedAt = new Date().toISOString();

            if (!planner[targetKey]) {
              planner[targetKey] = { prompt: "", plan: [], chat_history: [], updatedAt: new Date().toISOString() };
            }
            if (!Array.isArray(planner[targetKey].plan)) {
              planner[targetKey].plan = [];
            }

            planner[targetKey].plan.push(normalizeTask(movedTask));
            planner[targetKey].updatedAt = new Date().toISOString();
            appliedCount++;
          }
        }

        // 3. ADD TASK
        else if (action === "add" || (!action && !taskId && (mod.task || mod.task_name))) {
          const taskContent = mod.task || mod.task_name ? (typeof mod.task === "object" ? mod.task : mod) : mod;
          const normTask = normalizeTask({ ...taskContent, source: "ai" });
          if (!planner[targetDateStr]) {
            planner[targetDateStr] = { prompt: "", plan: [], chat_history: [], updatedAt: new Date().toISOString() };
          }
          planner[targetDateStr].plan.push(normTask);
          planner[targetDateStr].updatedAt = new Date().toISOString();
          appliedCount++;
        }

        // 4. TOGGLE COMPLETE
        else if (action === "toggle_complete" && taskId) {
          Object.keys(planner).forEach((dStr) => {
            if (planner[dStr] && Array.isArray(planner[dStr].plan)) {
              const idx = planner[dStr].plan.findIndex((t) => t.id === taskId);
              if (idx !== -1) {
                const isCompleted = mod.completed !== undefined ? mod.completed : true;
                planner[dStr].plan[idx].completed = isCompleted;
                planner[dStr].plan[idx].completedAt = isCompleted ? new Date().toISOString() : null;
                planner[dStr].plan[idx].updatedAt = new Date().toISOString();
                planner[dStr].updatedAt = new Date().toISOString();
                appliedCount++;
              }
            }
          });
        }

        // 5. UPDATE TASK (Explicit action="update" or implicit update matching taskId or targetName)
        else if (taskId || targetName) {
          const updates = mod.updates ? { ...mod.updates } : { ...mod };
          delete updates.action;
          delete updates.taskId;
          delete updates.task_id;
          delete updates.id;

          Object.keys(planner).forEach((dStr) => {
            if (planner[dStr] && Array.isArray(planner[dStr].plan)) {
              let idx = taskId ? planner[dStr].plan.findIndex((t) => t.id === taskId) : -1;
              if (idx === -1 && targetName) {
                idx = planner[dStr].plan.findIndex((t) => t.task.toLowerCase().trim().includes(targetName));
              }

              if (idx !== -1) {
                planner[dStr].plan[idx] = normalizeTask({
                  ...planner[dStr].plan[idx],
                  ...updates,
                  updatedAt: new Date().toISOString(),
                });
                planner[dStr].updatedAt = new Date().toISOString();
                appliedCount++;
              }
            }
          });
        }
      });

      // Sort all date plans chronologically before saving
      Object.keys(planner).forEach((dStr) => {
        if (planner[dStr] && Array.isArray(planner[dStr].plan)) {
          planner[dStr].plan = sortPlanChronologically(planner[dStr].plan);
        }
      });

      savePlannerStorage(planner);
      updateSidebarCounts();
      currentPlanData = planner[currentSelectedDate] ? planner[currentSelectedDate].plan : [];
      renderTimelineCards(currentPlanData);
      if (typeof updateAnalytics === "function") updateAnalytics(currentPlanData);
      return appliedCount > 0;
    },

    undoLastAction: () => {
      if (!undoStack || undoStack.length === 0) {
        showToast("Nothing to undo", "info");
        return false;
      }
      const previousPlanner = undoStack.pop();
      savePlannerStorage(previousPlanner);
      updateSidebarCounts();
      const dayData = getDayData(currentSelectedDate);
      currentPlanData = dayData.plan;
      renderTimelineCards(currentPlanData);
      renderChatThread(currentSelectedDate);
      showToast(`Undid last action (${undoStack.length} previous step(s) available)`, "success");
      return true;
    },

    addTask: (dateStr, taskObj) => {
      return window.dayflowAPI.executeActions([{ action: "add", task: taskObj }], dateStr);
    },

    updateTask: (taskId, updatesObj) => {
      return window.dayflowAPI.executeActions([{ action: "update", taskId, updates: updatesObj }]);
    },

    deleteTask: (taskId) => {
      return window.dayflowAPI.executeActions([{ action: "delete", taskId }]);
    },

    moveTask: (taskId, targetDateStr) => {
      return window.dayflowAPI.executeActions([{ action: "move", taskId, targetDate: targetDateStr }]);
    },

    toggleTaskCompletion: (taskId, isCompleted) => {
      return window.dayflowAPI.executeActions([{ action: "toggle_complete", taskId, completed: isCompleted }]);
    },
  };

  // ==========================================
  // Deterministic Time Conflict Engine
  // ==========================================
  function detectScheduleConflicts(planItems) {
    const conflicts = [];
    if (!Array.isArray(planItems)) return conflicts;

    for (let i = 0; i < planItems.length; i++) {
      for (let j = i + 1; j < planItems.length; j++) {
        const t1 = planItems[i];
        const t2 = planItems[j];
        const start1 = parseTimeToMinutes(t1.time);
        const start2 = parseTimeToMinutes(t2.time);

        if (start1 !== null && start2 !== null) {
          const end1 = start1 + parseDurationMinutes(t1.duration);
          const end2 = start2 + parseDurationMinutes(t2.duration);

          if (Math.max(start1, start2) < Math.min(end1, end2)) {
            conflicts.push({
              time: t1.time,
              taskA: t1.task,
              taskB: t2.task,
            });
          }
        }
      }
    }
    return conflicts;
  }

  // ==========================================
  // Confetti Engine
  // ==========================================
  function triggerConfetti() {
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ["#2563eb", "#0284c7", "#16a34a", "#d97706", "#64748b", "#3b82f6"];

    for (let i = 0; i < 90; i++) {
      particles.push({
        x: window.innerWidth / 2,
        y: window.innerHeight / 3,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.7) * 16,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rSpeed: (Math.random() - 0.5) * 10,
        opacity: 1,
      });
    }

    let animationFrame;
    function renderConfetti() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let activeCount = 0;

      particles.forEach((p) => {
        if (p.opacity <= 0) return;
        activeCount++;

        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.opacity -= 0.012;
        p.rotation += p.rSpeed;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });

      if (activeCount > 0) {
        animationFrame = requestAnimationFrame(renderConfetti);
      } else {
        cancelAnimationFrame(animationFrame);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    renderConfetti();
  }

  // ==========================================
  // Animated KPI Number Counter Engine
  // ==========================================
  function animateCounter(element, startVal, endVal, duration = 500, suffix = "") {
    if (!element) return;
    const startTime = performance.now();
    const isFloat = String(endVal).includes(".");

    function updateCounter(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const currentVal = startVal + (endVal - startVal) * easeProgress;

      element.textContent = isFloat ? `${currentVal.toFixed(1)}${suffix}` : `${Math.round(currentVal)}${suffix}`;

      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      }
    }

    requestAnimationFrame(updateCounter);
  }

  // ==========================================
  // Toast Notification Engine with Action Button
  // ==========================================
  function showToast(message, type = "success", duration = 3200) {
    if (!toastContainer) return;

    const toast = document.createElement("div");
    toast.className = `toast-item toast-${type}`;

    let iconSvg = "✓";
    if (type === "error") iconSvg = "⚠️";
    if (type === "info") iconSvg = "ℹ️";

    toast.innerHTML = `<span>${iconSvg}</span> <span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  function showToastWithAction(message, actionText, actionCallback, type = "success", duration = 6000) {
    if (!toastContainer) return;

    const toast = document.createElement("div");
    toast.className = `toast-item toast-${type}`;
    toast.style.display = "flex";
    toast.style.alignItems = "center";
    toast.style.justifyContent = "space-between";
    toast.style.gap = "12px";

    toast.innerHTML = `
      <div style="display:flex; align-items:center; gap:6px;">
        <span>✨</span>
        <span>${escapeHtml(message)}</span>
      </div>
      <button type="button" class="toast-action-btn" style="background:rgba(255,255,255,0.2); border:1px solid rgba(255,255,255,0.3); color:white; padding:3px 9px; border-radius:4px; font-size:0.75rem; cursor:pointer; font-weight:700;">${escapeHtml(actionText)}</button>
    `;

    const btn = toast.querySelector(".toast-action-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        actionCallback();
        toast.remove();
      });
    }

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // ==========================================
  // Onboarding & Shortcuts Modal Manager with Focus Trap
  // ==========================================
  function setupModalFocusTrap(modalElement) {
    if (!modalElement) return;
    modalElement.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        const focusable = modalElement.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            last.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === last) {
            first.focus();
            e.preventDefault();
          }
        }
      }
    });
  }

  setupModalFocusTrap(taskModal);
  setupModalFocusTrap(newDayModal);
  setupModalFocusTrap(shortcutsModal);

  function initOnboarding() {
    const isDismissed = localStorage.getItem("dayflow_onboarded") === "true";
    if (!isDismissed && onboardingBanner) {
      onboardingBanner.classList.remove("hidden");
    }
  }

  if (dismissOnboardingBtn) {
    dismissOnboardingBtn.addEventListener("click", () => {
      if (onboardingBanner) onboardingBanner.classList.add("hidden");
      localStorage.setItem("dayflow_onboarded", "true");
    });
  }

  function toggleShortcutsModal(show) {
    if (!shortcutsModal) return;
    if (show) {
      shortcutsModal.classList.remove("hidden");
    } else {
      shortcutsModal.classList.add("hidden");
    }
  }

  if (helpBtn) {
    helpBtn.addEventListener("click", () => toggleShortcutsModal(true));
  }
  if (closeShortcutsModal) {
    closeShortcutsModal.addEventListener("click", () => toggleShortcutsModal(false));
  }
  if (shortcutsModal) {
    shortcutsModal.addEventListener("click", (e) => {
      if (e.target === shortcutsModal) toggleShortcutsModal(false);
    });
  }

  // ==========================================
  // Dark / Light Theme Manager
  // ==========================================
  function initTheme() {
    const savedTheme = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = savedTheme || (systemPrefersDark ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);

    if (theme === "light") {
      if (themeMoonIcon) themeMoonIcon.classList.add("hidden");
      if (themeSunIcon) themeSunIcon.classList.remove("hidden");
    } else {
      if (themeSunIcon) themeSunIcon.classList.add("hidden");
      if (themeMoonIcon) themeMoonIcon.classList.remove("hidden");
    }

    if (currentPlanData && currentPlanData.length > 0) {
      renderCategoryPieChart(currentPlanData);
      renderWeeklyBarChart();
    }
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
      const newTheme = currentTheme === "dark" ? "light" : "dark";
      applyTheme(newTheme);
      showToast(`Switched to ${newTheme} mode`, "info");
    });
  }

  // ==========================================
  // Analytics Canvas Charts
  // ==========================================
  function saveDailyScoreHistory(score) {
    try {
      const today = getTodayStr();
      let history = JSON.parse(localStorage.getItem("dailyScoresHistory") || "{}");
      history[today] = score;
      localStorage.setItem("dailyScoresHistory", JSON.stringify(history));
    } catch (err) {}
  }

  function renderCategoryPieChart(planItems) {
    const canvas = document.getElementById("categoryPieChart");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = 380;
    const height = 180;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    if (!planItems || planItems.length === 0) {
      const isDark = (document.documentElement.getAttribute("data-theme") || "dark") === "dark";
      ctx.fillStyle = isDark ? "#64748b" : "#94a3b8";
      ctx.font = "500 12px Inter";
      ctx.textAlign = "center";
      ctx.fillText("Generate schedule to view distribution", width / 2, height / 2);
      return;
    }

    const categoryColors = {
      work: "#2563eb",
      study: "#0284c7",
      health: "#16a34a",
      personal: "#d97706",
      leisure: "#64748b",
    };

    const counts = {};
    planItems.forEach((item) => {
      const cat = (item.category || "personal").toLowerCase();
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const total = planItems.length;
    const centerX = 95;
    const centerY = height / 2;
    const outerRadius = 60;
    const innerRadius = 38;

    let startAngle = -Math.PI / 2;

    Object.keys(counts).forEach((cat) => {
      const sliceAngle = (counts[cat] / total) * (2 * Math.PI);
      const endAngle = startAngle + sliceAngle;
      const color = categoryColors[cat] || "#2563eb";

      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius, startAngle, endAngle);
      ctx.arc(centerX, centerY, innerRadius, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      startAngle = endAngle;
    });

    const isDarkTheme = (document.documentElement.getAttribute("data-theme") || "dark") === "dark";
    ctx.fillStyle = isDarkTheme ? "#FAFAFA" : "#111827";
    ctx.font = "700 16px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${total}`, centerX, centerY - 4);

    ctx.fillStyle = isDarkTheme ? "#A3A3A3" : "#6B7280";
    ctx.font = "500 9px Inter, sans-serif";
    ctx.fillText("BLOCKS", centerX, centerY + 10);

    const legendX = 185;
    let legendY = 25;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    Object.keys(counts).forEach((cat) => {
      const color = categoryColors[cat] || "#2563eb";
      const pct = Math.round((counts[cat] / total) * 100);

      ctx.beginPath();
      ctx.arc(legendX, legendY, 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.fillStyle = isDarkTheme ? "#FAFAFA" : "#111827";
      ctx.font = "600 11px Inter, sans-serif";
      const formattedCat = cat.charAt(0).toUpperCase() + cat.slice(1);
      ctx.fillText(`${formattedCat}`, legendX + 12, legendY);

      ctx.fillStyle = isDarkTheme ? "#A3A3A3" : "#6B7280";
      ctx.font = "500 11px Inter, sans-serif";
      ctx.fillText(`${counts[cat]} (${pct}%)`, legendX + 95, legendY);

      legendY += 26;
    });
  }

  function renderWeeklyCompletionChart() {
    const canvas = document.getElementById("weeklyBarChart");
    const isDark = (document.documentElement.getAttribute("data-theme") || "dark") === "dark";
    const planner = getPlannerStorage();

    const days = [];
    const scores = [];
    const stats = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const dateKey = `${yyyy}-${mm}-${dd}`;
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      days.push(dayName);

      const dayObj = planner[dateKey];
      const planItems = dayObj && Array.isArray(dayObj.plan) ? dayObj.plan : (dateKey === currentSelectedDate ? currentPlanData : []);
      const totalTasks = planItems.length;
      const completedTasks = planItems.filter((item) => Boolean(item.completed)).length;
      const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      scores.push(completionRate);
      stats.push({ dateKey, dayName, totalTasks, completedTasks, completionRate });
    }

    // Dynamic style & tooltip update for HTML trend bar elements if present
    const domBars = document.querySelectorAll(".trend-bar, .bar-element, .bar-fill");
    domBars.forEach((bar, idx) => {
      if (stats[idx]) {
        const rate = stats[idx].completionRate;
        bar.style.height = `${rate}%`;
        bar.setAttribute("title", `${stats[idx].dayName}: ${rate}% (${stats[idx].completedTasks}/${stats[idx].totalTasks} tasks)`);
      }
    });

    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = 380;
    const height = 180;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const chartLeft = 35;
    const chartBottom = 145;
    const chartHeight = 110;
    const barWidth = 26;
    const gap = (width - chartLeft - 20) / 7;

    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    ctx.lineWidth = 1;
    for (let h = 0; h <= 100; h += 25) {
      const y = chartBottom - (h / 100) * chartHeight;
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(width - 15, y);
      ctx.stroke();

      ctx.fillStyle = isDark ? "#A3A3A3" : "#6B7280";
      ctx.font = "500 9px Inter";
      ctx.textAlign = "right";
      ctx.fillText(`${h}%`, chartLeft - 6, y + 3);
    }

    scores.forEach((score, idx) => {
      const x = chartLeft + idx * gap + 10;
      const bHeight = Math.max(4, (score / 100) * chartHeight);
      const y = chartBottom - bHeight;

      if (idx === 6) {
        ctx.fillStyle = isDark ? "#60A5FA" : "#2563EB";
      } else {
        ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.2)" : "rgba(37, 99, 235, 0.25)";
      }

      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, barWidth, bHeight, [4, 4, 0, 0]);
      } else {
        ctx.rect(x, y, barWidth, bHeight);
      }
      ctx.fill();

      if (score > 0) {
        ctx.fillStyle = isDark ? "#60A5FA" : "#2563EB";
        ctx.font = "600 9px Inter";
        ctx.textAlign = "center";
        ctx.fillText(`${score}%`, x + barWidth / 2, Math.max(12, y - 4));
      }

      ctx.fillStyle = idx === 6 ? (isDark ? "#FAFAFA" : "#111827") : (isDark ? "#A3A3A3" : "#6B7280");
      ctx.font = idx === 6 ? "700 10px Inter" : "500 10px Inter";
      ctx.textAlign = "center";
      ctx.fillText(days[idx], x + barWidth / 2, chartBottom + 16);
    });
  }

  const renderWeeklyBarChart = renderWeeklyCompletionChart;

  function calculateScore(planItems) {
    if (!planItems || planItems.length === 0) return 0;
    const total = planItems.length;
    const completed = planItems.filter((i) => i.completed).length;
    return Math.min(100, Math.round((completed / total) * 100));
  }

  // ==========================================
  // Dashboard Metrics & Analytics Controller
  // ==========================================
  function updateDashboard(planItems) {
    if (!planItems || planItems.length === 0) {
      if (dashboardSection) dashboardSection.classList.add("hidden");
      if (postGenSection) postGenSection.classList.add("hidden");
      if (kpiTasksValue) kpiTasksValue.textContent = "0 / 0";
      if (kpiTasksSub) kpiTasksSub.textContent = "No schedule set";
      if (kpiScoreValue) kpiScoreValue.textContent = "0%";
      if (kpiScoreSub) kpiScoreSub.textContent = "Ready to track";
      if (kpiHoursValue) kpiHoursValue.textContent = "0.0h";
      if (kpiFocusValue) kpiFocusValue.textContent = "0.0h";
      if (kpiBreakValue) kpiBreakValue.textContent = "0.0h";
      return;
    }

    if (dashboardSection) dashboardSection.classList.remove("hidden");
    if (postGenSection) postGenSection.classList.remove("hidden");

    const totalTasks = planItems.length;
    const completedTasks = planItems.filter((i) => i.completed).length;
    const completionPct = Math.round((completedTasks / totalTasks) * 100) || 0;

    if (kpiTasksValue) kpiTasksValue.textContent = `${completedTasks} / ${totalTasks}`;
    if (kpiTasksSub) kpiTasksSub.textContent = `${completionPct}% completed`;

    let focusCount = 0;
    let breakCount = 0;
    planItems.forEach((item) => {
      const cat = (item.category || "personal").toLowerCase();
      if (cat === "work" || cat === "study") focusCount++;
      if (cat === "health" || cat === "leisure" || cat === "personal") breakCount++;
    });

    const balanceRatio = totalTasks > 0 ? (focusCount / totalTasks) * 100 : 0;
    const productivityScore = Math.min(100, Math.round(completionPct * 0.7 + balanceRatio * 0.3));

    if (kpiScoreValue) animateCounter(kpiScoreValue, 0, productivityScore, 500, "%");
    if (kpiScoreSub) kpiScoreSub.textContent = productivityScore >= 80 ? "Optimal Flow ⚡" : "Balanced Workday";

    saveDailyScoreHistory(productivityScore);

    const hoursPlanned = parseFloat((totalTasks * 0.85).toFixed(1));
    const focusHours = parseFloat((focusCount * 1.0).toFixed(1));
    const breakHours = parseFloat((breakCount * 0.7).toFixed(1));

    if (kpiHoursValue) animateCounter(kpiHoursValue, 0, hoursPlanned, 500, "h");
    if (kpiFocusValue) animateCounter(kpiFocusValue, 0, focusHours, 500, "h");
    if (kpiBreakValue) animateCounter(kpiBreakValue, 0, breakHours, 500, "h");

    renderCategoryPieChart(planItems);
    renderWeeklyCompletionChart();
  }

  const updateAnalytics = updateDashboard;


  // ==========================================
  // Multi-Day Sidebar Navigation Controller
  // ==========================================
  function updateSidebarCounts() {
    const planner = getPlannerStorage();
    const todayStr = getTodayStr();
    const tomorrowStr = getTomorrowStr();

    if (todayNavDate) todayNavDate.textContent = formatNavDateSub(todayStr);
    if (tomorrowNavDate) tomorrowNavDate.textContent = formatNavDateSub(tomorrowStr);

    const todayCount = planner[todayStr] && Array.isArray(planner[todayStr].plan) ? planner[todayStr].plan.length : 0;
    const tomorrowCount = planner[tomorrowStr] && Array.isArray(planner[tomorrowStr].plan) ? planner[tomorrowStr].plan.length : 0;

    if (todayTaskBadge) todayTaskBadge.textContent = String(todayCount);
    if (tomorrowTaskBadge) tomorrowTaskBadge.textContent = String(tomorrowCount);

    if (upcomingDatesList) {
      upcomingDatesList.innerHTML = "";
      const dates = Object.keys(planner)
        .filter((d) => d > tomorrowStr && Array.isArray(planner[d].plan) && planner[d].plan.length > 0)
        .sort();

      dates.forEach((dStr) => {
        const count = planner[dStr].plan.length;
        const isActive = dStr === currentSelectedDate ? "active" : "";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `nav-item ${isActive}`;
        btn.setAttribute("data-date-str", dStr);

        btn.innerHTML = `
          <div class="nav-item-left">
            <span class="nav-icon">🗓️</span>
            <div class="nav-text-group">
              <span class="nav-label">${formatNavDateSub(dStr)}</span>
              <span class="nav-date-sub">${dStr}</span>
            </div>
          </div>
          <span class="nav-badge">${count}</span>
        `;

        btn.addEventListener("click", () => switchSelectedDate(dStr));
        upcomingDatesList.appendChild(btn);
      });
    }
  }

  const updateSidebarBadges = updateSidebarCounts;

  function switchSelectedDate(targetDateStr) {
    currentSelectedDate = targetDateStr;
    const todayStr = getTodayStr();
    const tomorrowStr = getTomorrowStr();

    if (navItemToday) navItemToday.classList.remove("active");
    if (navItemTomorrow) navItemTomorrow.classList.remove("active");

    if (upcomingDatesList) {
      upcomingDatesList.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    }

    if (targetDateStr === todayStr) {
      if (navItemToday) navItemToday.classList.add("active");
      if (activeDateTitle) activeDateTitle.textContent = "Today's Schedule";
    } else if (targetDateStr === tomorrowStr) {
      if (navItemTomorrow) navItemTomorrow.classList.add("active");
      if (activeDateTitle) activeDateTitle.textContent = "Tomorrow's Schedule";
    } else {
      const matchingItem = upcomingDatesList ? upcomingDatesList.querySelector(`[data-date-str="${targetDateStr}"]`) : null;
      if (matchingItem) matchingItem.classList.add("active");
      if (activeDateTitle) activeDateTitle.textContent = `${formatNavDateSub(targetDateStr)} Schedule`;
    }

    if (activeDateBadge) activeDateBadge.textContent = formatDisplayDate(targetDateStr);

    const dayData = getDayData(targetDateStr);
    if (tasksInput) tasksInput.value = dayData.prompt || "";
    currentPlanData = dayData.plan;

    renderTimelineCards(currentPlanData);
    renderChatThread(targetDateStr);
    updateSidebarCounts();
  }

  if (navItemToday) {
    navItemToday.addEventListener("click", () => switchSelectedDate(getTodayStr()));
  }
  if (navItemTomorrow) {
    navItemTomorrow.addEventListener("click", () => switchSelectedDate(getTomorrowStr()));
  }
  if (newDayBtn) {
    newDayBtn.addEventListener("click", () => {
      if (newDayModal) {
        if (newDayPicker) newDayPicker.value = getTomorrowStr();
        newDayModal.classList.remove("hidden");
      }
    });
  }

  if (closeNewDayModalBtn) {
    closeNewDayModalBtn.addEventListener("click", () => newDayModal.classList.add("hidden"));
  }
  if (cancelNewDayModalBtn) {
    cancelNewDayModalBtn.addEventListener("click", () => newDayModal.classList.add("hidden"));
  }

  if (newDayForm) {
    newDayForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const chosenDate = newDayPicker.value;
      if (chosenDate) {
        newDayModal.classList.add("hidden");
        switchSelectedDate(chosenDate);
        showToast(`Created schedule view for ${formatDisplayDate(chosenDate)}`, "info");
      }
    });
  }

  // ==========================================
  // Timeline Card Renderer with Chronological Sorting
  // ==========================================
  function renderEmptyState() {
    const emptyHtml = `
      <div class="empty-state">
        <div class="empty-icon">✨</div>
        <div class="empty-title">Ready to organize ${currentSelectedDate === getTodayStr() ? "today" : formatNavDateSub(currentSelectedDate)}?</div>
        <div class="empty-subtitle">Describe your tasks above or chat with AI below to optimize your schedule.</div>
      </div>
    `;
    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = emptyHtml;
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = emptyHtml;

    if (filterBar) filterBar.classList.add("hidden");
    if (copyBtn) copyBtn.classList.add("hidden");
    if (gcalBtn) gcalBtn.classList.add("hidden");
    if (icalBtn) icalBtn.classList.add("hidden");
    if (postGenSection) postGenSection.classList.add("hidden");
    updateDashboard([]);
  }

  function renderTimelineCards(planItems) {
    if (!planItems || planItems.length === 0) {
      renderEmptyState();
      return;
    }

    // Chronologically sort plan items by 24-hour time minutes
    sortPlanChronologically(planItems);

    const categoryIcons = {
      work: "💼",
      study: "📚",
      health: "🧘",
      personal: "🏡",
      leisure: "☕",
    };

    // Run deterministic conflict detection
    const conflicts = detectScheduleConflicts(planItems);
    if (conflicts.length > 0) {
      showToast(`⚠️ Schedule conflict detected at ${conflicts[0].time}`, "info", 4000);
    }

    let cardsHtml = "";
    planItems.forEach((item, index) => {
      const category = (item.category || "personal").toLowerCase();
      const priority = (item.priority || "medium").toLowerCase();
      const energy = (item.energy_level || "medium").toLowerCase();
      const time = item.time || "";
      const task = item.task || "";
      const duration = item.duration || "45 mins";
      const breakTip = item.suggested_break || "5 min break";
      const isCompleted = item.completed ? "completed" : "";
      const isChecked = item.completed ? "checked" : "";
      const catIcon = categoryIcons[category] || "📌";
      const taskId = item.id;

      const subtasks = Array.isArray(item.subtasks) && item.subtasks.length > 0
        ? item.subtasks
        : ["Review requirements", "Focus execution", "Verify output"];

      const subtaskStates = item.subtaskStates || {};

      let subtasksHtml = "";
      subtasks.forEach((st, stIdx) => {
        const isSubDone = subtaskStates[stIdx] ? "completed" : "";
        const isSubChecked = subtaskStates[stIdx] ? "checked" : "";
        subtasksHtml += `
          <div class="subtask-item ${isSubDone}">
            <input type="checkbox" class="subtask-checkbox" data-task-id="${taskId}" data-sub-idx="${stIdx}" ${isSubChecked}>
            <span>${escapeHtml(st)}</span>
          </div>
        `;
      });

      cardsHtml += `
        <div class="timeline-node-item category-${category}">
          <div class="node-circle" title="Node ${index + 1}">
            <div class="node-circle-inner"></div>
          </div>

          <div class="timeline-card-v2 category-${category} ${isCompleted}" data-category="${category}" data-id="${taskId}">
            <div class="card-main-row">
              <div class="card-left-content">
                <input type="checkbox" class="task-checkbox" data-id="${taskId}" ${isChecked} title="Toggle task completion">
                <span class="time-badge">${escapeHtml(time)}</span>
                <div>
                  <span class="task-text">${escapeHtml(task)}</span>
                  <div class="card-meta-pills">
                    <span class="meta-pill priority-${priority}">🔥 ${priority}</span>
                    <span class="meta-pill energy-${energy}">⚡ ${energy} energy</span>
                    <span class="meta-pill break-pill">☕ ${escapeHtml(breakTip)}</span>
                    <span class="meta-pill">⏱️ ${escapeHtml(duration)}</span>
                  </div>
                </div>
              </div>

              <div class="card-right-controls">
                <span class="category-badge-pill">${catIcon} ${escapeHtml(category)}</span>
                
                <div class="card-actions-group">
                  <button type="button" class="btn-action-icon btn-action-edit" data-id="${taskId}" title="Edit Task">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                  </button>
                  <button type="button" class="btn-action-icon btn-action-delete" data-id="${taskId}" title="Delete Task">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                  </button>
                </div>

                <button type="button" class="btn-collapse-toggle" data-id="${taskId}" title="Toggle subtasks & details">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
              </div>
            </div>

            <div class="card-details-collapsible" id="details-${taskId}">
              <div class="subtasks-checklist-container">
                <div class="subtask-checklist-title">📋 Sub-task Checklist:</div>
                ${subtasksHtml}
              </div>
            </div>
          </div>
        </div>
      `;
    });

    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = cardsHtml;
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = cardsHtml;

    if (filterBar) filterBar.classList.remove("hidden");
    if (copyBtn) copyBtn.classList.remove("hidden");
    if (gcalBtn) gcalBtn.classList.remove("hidden");
    if (icalBtn) icalBtn.classList.remove("hidden");

    updateDashboard(planItems);
    bindCheckboxes();
    bindSubtaskCheckboxes();
    bindCollapsibles();
    bindCardCrudActions();
    renderLiveTimeIndicator();
  }

  function renderLiveTimeIndicator() {
    if (!primaryTimelineDiv) return;
    const now = new Date();
    const hours = now.getHours();
    const formattedTime = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const existingIndicator = document.getElementById("liveTimeIndicator");
    if (existingIndicator) existingIndicator.remove();

    const indicator = document.createElement("div");
    indicator.id = "liveTimeIndicator";
    indicator.className = "current-time-indicator";
    indicator.style.top = `${Math.min(95, Math.max(5, (hours / 24) * 100))}%`;
    indicator.innerHTML = `<span class="current-time-label">LIVE ${formattedTime}</span>`;

    primaryTimelineDiv.appendChild(indicator);
  }

  function bindCheckboxes() {
    const checkboxes = document.querySelectorAll(".task-checkbox");
    checkboxes.forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const taskId = e.target.getAttribute("data-id");
        if (taskId) {
          window.dayflowAPI.toggleTaskCompletion(taskId, e.target.checked);

          const parentCard = e.target.closest(".timeline-card-v2");
          if (parentCard) {
            if (e.target.checked) {
              parentCard.classList.add("completed");
            } else {
              parentCard.classList.remove("completed");
            }
          }

          const totalCount = currentPlanData.length;
          const completedCount = currentPlanData.filter((i) => i.completed).length;

          if (e.target.checked && completedCount === totalCount && totalCount > 0) {
            triggerConfetti();
            showToast("🎉 All tasks completed! Perfect Flow!", "success", 4000);
          }
        }
      });
    });
  }

  function bindSubtaskCheckboxes() {
    const subCheckboxes = document.querySelectorAll(".subtask-checkbox");
    subCheckboxes.forEach((scb) => {
      scb.addEventListener("change", (e) => {
        const taskId = e.target.getAttribute("data-task-id");
        const subIdx = parseInt(e.target.getAttribute("data-sub-idx"), 10);

        if (taskId) {
          const taskObj = currentPlanData.find((t) => t.id === taskId);
          if (taskObj) {
            if (!taskObj.subtaskStates) taskObj.subtaskStates = {};
            taskObj.subtaskStates[subIdx] = e.target.checked;
            window.dayflowAPI.updateTask(taskId, { subtaskStates: taskObj.subtaskStates });

            const subItemDiv = e.target.closest(".subtask-item");
            if (subItemDiv) {
              if (e.target.checked) {
                subItemDiv.classList.add("completed");
              } else {
                subItemDiv.classList.remove("completed");
              }
            }
          }
        }
      });
    });
  }

  function bindCollapsibles() {
    const toggles = document.querySelectorAll(".btn-collapse-toggle");
    toggles.forEach((btn) => {
      btn.addEventListener("click", () => {
        const parentCard = btn.closest(".timeline-card-v2");
        if (parentCard) {
          parentCard.classList.toggle("expanded");
        }
      });
    });
  }

  function bindCardCrudActions() {
    const editBtns = document.querySelectorAll(".btn-action-edit");
    editBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const taskId = btn.getAttribute("data-id");
        const taskObj = currentPlanData.find((t) => t.id === taskId);
        if (taskObj && taskModal) {
          if (taskModalTitle) taskModalTitle.textContent = "✏️ Edit Task";
          if (modalTaskId) modalTaskId.value = taskObj.id;
          if (modalTaskText) modalTaskText.value = taskObj.task;
          if (modalTime) modalTime.value = taskObj.time;
          if (modalCategory) modalCategory.value = taskObj.category || "work";
          if (modalPriority) modalPriority.value = taskObj.priority || "medium";
          if (modalEnergy) modalEnergy.value = taskObj.energy_level || "medium";
          if (modalDuration) modalDuration.value = taskObj.duration || "45 mins";
          if (modalSubtasks) modalSubtasks.value = Array.isArray(taskObj.subtasks) ? taskObj.subtasks.join("\n") : "";

          taskModal.classList.remove("hidden");
        }
      });
    });

    const deleteBtns = document.querySelectorAll(".btn-action-delete");
    deleteBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const taskId = btn.getAttribute("data-id");
        if (taskId && confirm("Remove this task card from your schedule?")) {
          window.dayflowAPI.deleteTask(taskId);
          showToast("Task deleted", "info");
        }
      });
    });
  }

  // ==========================================
  // Conversational AI Chat Panel Controller
  // ==========================================
  function renderChatThread(dateStr = currentSelectedDate) {
    if (!chatThread) return;

    chatThread.innerHTML = "";
    const history = getChatHistory(dateStr);

    if (!history || history.length === 0) {
      const welcomeBubble = document.createElement("div");
      welcomeBubble.className = "chat-msg-row assistant";
      welcomeBubble.innerHTML = `
        <div class="chat-bubble chat-bubble-assistant">
          👋 Hi! I'm your Conversational AI Planning Assistant. Ask me to adjust your timeline, explain decisions, or optimize focus blocks.
        </div>
        <span class="chat-msg-time">Just now</span>
      `;
      chatThread.appendChild(welcomeBubble);
      renderSuggestions(["Why this schedule?", "Shift afternoon tasks +30m", "Optimize focus time"]);
      return;
    }

    history.forEach((msg) => {
      const row = document.createElement("div");
      row.className = `chat-msg-row ${msg.role}`;

      let extraMarkup = "";
      if (msg.actionsCount) {
        extraMarkup += `<span class="chat-badge-mod">✨ Applied ${msg.actionsCount} modification(s)</span>`;
      }

      row.innerHTML = `
        <div class="chat-bubble chat-bubble-${msg.role}">
          ${escapeHtml(msg.content)}
          ${extraMarkup}
        </div>
        <span class="chat-msg-time">${msg.timestamp || ""}</span>
      `;

      chatThread.appendChild(row);
    });

    chatThread.scrollTop = chatThread.scrollHeight;
  }

  function renderSuggestions(suggestionsArray) {
    if (!chatSuggestionsContainer) return;
    if (!suggestionsArray || suggestionsArray.length === 0) {
      chatSuggestionsContainer.classList.add("hidden");
      return;
    }

    chatSuggestionsContainer.innerHTML = "";
    chatSuggestionsContainer.classList.remove("hidden");

    suggestionsArray.forEach((text) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chat-suggestion-chip";
      chip.textContent = text;
      chip.addEventListener("click", () => {
        if (chatInputText) {
          chatInputText.value = text;
          handleChatSubmit();
        }
      });
      chatSuggestionsContainer.appendChild(chip);
    });
  }

  async function handleChatSubmit() {
    if (!chatInputText) return;
    const text = chatInputText.value.trim();
    if (!text) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsgObj = { role: "user", content: text, timestamp: timeStr };

    const history = getChatHistory(currentSelectedDate);
    history.push(userMsgObj);
    saveChatHistory(currentSelectedDate, history);

    chatInputText.value = "";
    renderChatThread(currentSelectedDate);

    // Disable input while loading assistant response
    if (sendChatBtn) sendChatBtn.disabled = true;

    // Append loading bubble
    const loadingRow = document.createElement("div");
    loadingRow.className = "chat-msg-row assistant";
    loadingRow.id = "chatLoadingRow";
    loadingRow.innerHTML = `
      <div class="chat-bubble chat-bubble-assistant">
        <div class="typing-indicator" style="display:inline-flex; gap:4px;">
          <span>•</span><span>•</span><span>•</span>
        </div>
      </div>
    `;
    chatThread.appendChild(loadingRow);
    chatThread.scrollTop = chatThread.scrollHeight;

    try {
      const boundedHistory = history.slice(-12);
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          selected_date: currentSelectedDate,
          current_schedule: currentPlanData,
          chat_history: boundedHistory,
          planner_memory: getPlannerMemory(),
        }),
      });

      const data = await response.json();
      if (document.getElementById("chatLoadingRow")) document.getElementById("chatLoadingRow").remove();

      if (sendChatBtn) sendChatBtn.disabled = false;

      if (data.error) {
        showToast(data.error, "error");
        return;
      }

      if (data.updated_memory) {
        savePlannerMemory(data.updated_memory);
      }

      let actionsAppliedCount = 0;
      let needsConfirmation = false;
      const confidence = data.confidence !== undefined ? data.confidence : 1.0;

      if (Array.isArray(data.modifications) && data.modifications.length > 0) {
        if (confidence >= 0.75) {
          window.dayflowAPI.executeActions(data.modifications, currentSelectedDate);
          actionsAppliedCount = data.modifications.length;
          showToastWithAction(data.summary || "AI updated schedule", "Undo", () => {
            window.dayflowAPI.undoLastAction();
          });
        } else {
          needsConfirmation = true;
        }
      }

      const assistantMsgObj = {
        role: "assistant",
        content: data.reply || "Done!",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        actionsCount: actionsAppliedCount,
      };

      history.push(assistantMsgObj);
      saveChatHistory(currentSelectedDate, history);
      renderChatThread(currentSelectedDate);

      // Low confidence confirmation button inside assistant row
      if (needsConfirmation) {
        const lastRow = chatThread.lastElementChild;
        if (lastRow) {
          const confirmBtn = document.createElement("button");
          confirmBtn.className = "btn-apply-mods";
          confirmBtn.innerHTML = `✓ Confirm & Apply ${data.modifications.length} Modification(s)`;
          confirmBtn.addEventListener("click", () => {
            window.dayflowAPI.executeActions(data.modifications, currentSelectedDate);
            confirmBtn.remove();
            showToastWithAction("Schedule modifications applied!", "Undo", () => window.dayflowAPI.undoLastAction());
          });
          lastRow.appendChild(confirmBtn);
        }
      }

      renderSuggestions(data.suggestions || []);

    } catch (err) {
      if (document.getElementById("chatLoadingRow")) document.getElementById("chatLoadingRow").remove();
      if (sendChatBtn) sendChatBtn.disabled = false;
      showToast("Assistant connection error", "error");
    }
  }

  if (sendChatBtn) {
    sendChatBtn.addEventListener("click", handleChatSubmit);
  }

  if (chatInputText) {
    chatInputText.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleChatSubmit();
      }
    });
  }

  if (clearChatBtn) {
    clearChatBtn.addEventListener("click", () => {
      if (confirm(`Clear chat thread for ${formatNavDateSub(currentSelectedDate)}?`)) {
        saveChatHistory(currentSelectedDate, []);
        renderChatThread(currentSelectedDate);
        showToast("Chat thread cleared", "info");
      }
    });
  }

  if (chatVoiceBtn) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      chatVoiceBtn.addEventListener("click", () => recognition.start());

      recognition.onstart = () => showToast("Speak now to assistant...", "info");
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (chatInputText) {
          chatInputText.value = transcript;
          handleChatSubmit();
        }
      };
    }
  }

  // Add Task Modal Controls
  if (openAddTaskBtn) {
    openAddTaskBtn.addEventListener("click", () => {
      if (taskModal) {
        if (taskModalTitle) taskModalTitle.textContent = "✨ Add New Task";
        if (modalTaskId) modalTaskId.value = "";
        if (modalTaskText) modalTaskText.value = "";
        if (modalTime) modalTime.value = "09:00 AM";
        if (modalCategory) modalCategory.value = "work";
        if (modalPriority) modalPriority.value = "medium";
        if (modalEnergy) modalEnergy.value = "medium";
        if (modalDuration) modalDuration.value = "45 mins";
        if (modalSubtasks) modalSubtasks.value = "Review requirements\nFocus execution\nVerify output";

        taskModal.classList.remove("hidden");
        if (modalTaskText) modalTaskText.focus();
      }
    });
  }

  if (closeTaskModalBtn) {
    closeTaskModalBtn.addEventListener("click", () => taskModal.classList.add("hidden"));
  }
  if (cancelTaskModalBtn) {
    cancelTaskModalBtn.addEventListener("click", () => taskModal.classList.add("hidden"));
  }

  if (taskForm) {
    taskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const taskId = modalTaskId.value;
      const subtaskLines = modalSubtasks.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const taskData = {
        task: modalTaskText.value.trim(),
        time: modalTime.value.trim() || "09:00 AM",
        category: modalCategory.value,
        priority: modalPriority.value,
        energy_level: modalEnergy.value,
        duration: modalDuration.value.trim() || "45 mins",
        subtasks: subtaskLines.length > 0 ? subtaskLines : ["Review requirements", "Focus execution", "Verify output"],
      };

      if (taskId) {
        window.dayflowAPI.updateTask(taskId, taskData);
        showToast("Task updated successfully!", "success");
      } else {
        window.dayflowAPI.addTask(currentSelectedDate, taskData);
        showToast("New task added to timeline!", "success");
      }

      taskModal.classList.add("hidden");
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ==========================================
  // Conversational AI Planner & Generation Handler
  // ==========================================
  async function handleGenerate(e) {
    if (e) e.preventDefault();
    if (!tasksInput) return;

    const tasks = tasksInput.value.trim();
    if (!tasks) {
      showToast("Please enter some tasks or select a preset template first!", "error");
      return;
    }

    if (generateBtn) {
      generateBtn.disabled = true;
      generateBtn.style.opacity = "0.7";
    }

    if (cancelStreamBtn) cancelStreamBtn.classList.remove("hidden");
    activeAbortController = new AbortController();

    const isRegenerateExplicit = /generate (a )?(completely )?new plan|scrap (this|schedule|plan)|start over|new schedule/i.test(tasks);
    const currentDayData = getDayData(currentSelectedDate);
    const hasExistingSchedule = currentDayData.plan && currentDayData.plan.length > 0;

    // Conversational AI Edit Mode Route
    if (hasExistingSchedule && !isRegenerateExplicit) {
      if (streamProgressBadge) streamProgressBadge.textContent = "AI is analyzing and editing your schedule...";
      if (skeletonLoader) skeletonLoader.classList.remove("hidden");

      try {
        const response = await fetch("/api/edit-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instruction: tasks,
            current_schedule: currentDayData.plan,
            selected_date: currentSelectedDate,
          }),
          signal: activeAbortController.signal,
        });

        const data = await response.json();
        if (skeletonLoader) skeletonLoader.classList.add("hidden");

        if (data.error) {
          showToast(data.error, "error");
          restoreUiButtons();
          return;
        }

        if (data.intent === "regenerate") {
          // AI classified intent as full regeneration -> proceed to streaming full plan API below
        } else {
          if (Array.isArray(data.modifications) && data.modifications.length > 0) {
            window.dayflowAPI.executeActions(data.modifications, currentSelectedDate);

            if (Array.isArray(data.conflicts) && data.conflicts.length > 0) {
              const conflictInfo = data.conflicts[0];
              showToast(`⚠️ Schedule overlap detected at ${conflictInfo.time}`, "info", 5000);
            }

            showToastWithAction(data.summary || "AI updated your schedule", "Undo", () => {
              window.dayflowAPI.undoLastAction();
            });
          } else {
            showToast(data.summary || "No schedule modifications required", "info");
          }

          restoreUiButtons();
          return;
        }
      } catch (err) {
        if (err.name === "AbortError") {
          showToast("Generation cancelled", "info");
          restoreUiButtons();
          return;
        }
        console.warn("Edit API error, falling back to full streaming generation:", err);
      }
    }

    // Full Schedule Generation Route (Streaming & REST Fallback)
    if (skeletonLoader) skeletonLoader.classList.remove("hidden");
    if (streamProgressBadge) streamProgressBadge.textContent = "Groq AI is architecting your timeline...";
    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = "";
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = "";
    if (filterBar) filterBar.classList.add("hidden");
    if (copyBtn) copyBtn.classList.add("hidden");
    if (icalBtn) icalBtn.classList.add("hidden");

    let streamSuccess = false;

    try {
      const response = await fetch("/api/generate-plan-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks }),
        signal: activeAbortController.signal,
      });

      if (response.ok && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let accumulatedRawText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.slice(6).trim();
              if (dataStr === "[DONE]") break;
              try {
                const parsedChunk = JSON.parse(dataStr);
                if (parsedChunk.error) {
                  if (skeletonLoader) skeletonLoader.classList.add("hidden");
                  renderErrorState(parsedChunk.error);
                  showToast(parsedChunk.error, "error");
                  restoreUiButtons();
                  return;
                }
                if (parsedChunk.content) accumulatedRawText += parsedChunk.content;
              } catch (err) {}
            }
          }
        }

        if (accumulatedRawText.trim()) {
          let cleanContent = accumulatedRawText.trim();
          if (cleanContent.startsWith("```")) {
            const lines = cleanContent.split("\n");
            cleanContent = lines.slice(1, lines[lines.length - 1]?.startsWith("```") ? -1 : undefined).join("\n").trim();
          }

          try {
            const parsedObj = JSON.parse(cleanContent);
            if (parsedObj && Array.isArray(parsedObj.plan)) {
              currentPlanData = saveDaySchedule(currentSelectedDate, parsedObj.plan, tasks);
              if (skeletonLoader) skeletonLoader.classList.add("hidden");
              renderTimelineCards(currentPlanData);
              showToast("AI Timeline Generated Successfully! 🚀", "success");
              streamSuccess = true;
            }
          } catch (e) {
            const match = cleanContent.match(/\{.*"plan"\s*:\s*\[.*\].*\}/s);
            if (match) {
              try {
                const parsedObj = JSON.parse(match[0]);
                if (parsedObj && Array.isArray(parsedObj.plan)) {
                  currentPlanData = saveDaySchedule(currentSelectedDate, parsedObj.plan, tasks);
                  if (skeletonLoader) skeletonLoader.classList.add("hidden");
                  renderTimelineCards(currentPlanData);
                  showToast("AI Timeline Generated Successfully! 🚀", "success");
                  streamSuccess = true;
                }
              } catch (err) {}
            }
          }
        }
      }
    } catch (err) {
      if (err.name === "AbortError") {
        showToast("Generation cancelled", "info");
        restoreUiButtons();
        return;
      }
      console.warn("Streaming API error, falling back to REST API:", err);
    }

    if (!streamSuccess && (!currentPlanData || currentPlanData.length === 0)) {
      try {
        const response = await fetch("/api/generate-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tasks }),
          signal: activeAbortController ? activeAbortController.signal : undefined,
        });

        const data = await response.json();
        if (skeletonLoader) skeletonLoader.classList.add("hidden");

        if (data.error) {
          renderErrorState(data.error);
          showToast(data.error, "error");
          restoreUiButtons();
          return;
        }

        if (data.plan && Array.isArray(data.plan)) {
          currentPlanData = saveDaySchedule(currentSelectedDate, data.plan, tasks);
          renderTimelineCards(currentPlanData);
          showToast("AI Timeline Generated Successfully! 🚀", "success");
        } else {
          renderErrorState("Unexpected response format from server.");
        }
      } catch (err) {
        if (err.name === "AbortError") {
          showToast("Generation cancelled", "info");
        } else {
          console.error("API error:", err);
          if (skeletonLoader) skeletonLoader.classList.add("hidden");
          renderErrorState("Failed to generate plan. Please check backend connection.");
          showToast("Backend connection error", "error");
        }
      }
    }

    restoreUiButtons();
  }

  function restoreUiButtons() {
    activeAbortController = null;
    if (skeletonLoader) skeletonLoader.classList.add("hidden");
    if (generateBtn) {
      generateBtn.disabled = false;
      generateBtn.style.opacity = "1";
    }
    if (cancelStreamBtn) cancelStreamBtn.classList.add("hidden");
  }

  function renderErrorState(message) {
    const errorHtml = `
      <div class="error-card" style="padding: 16px; background: rgba(220, 38, 38, 0.1); border: 1px solid #dc2626; border-radius: 8px; color: #dc2626; margin-top: 16px;">
        <strong>⚠️ Generation Error:</strong> ${escapeHtml(message)}
      </div>
    `;
    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = errorHtml;
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = errorHtml;
  }

  // ==========================================
  // Event Listeners & Binding
  // ==========================================
  templateChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const templateText = chip.getAttribute("data-template");
      if (templateText && tasksInput) {
        tasksInput.value = templateText;
        tasksInput.focus();
        showToast("Template loaded into editor", "info");
      }
    });
  });

  if (cancelStreamBtn) {
    cancelStreamBtn.addEventListener("click", () => {
      if (activeAbortController) {
        activeAbortController.abort();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (confirm(`Clear current schedule for ${formatNavDateSub(currentSelectedDate)}?`)) {
        saveDaySchedule(currentSelectedDate, [], "");
        if (tasksInput) tasksInput.value = "";
        currentPlanData = [];
        renderEmptyState();
        showToast("Schedule cleared", "info");
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      if (!currentPlanData || currentPlanData.length === 0) return;
      const formattedText = currentPlanData
        .map((item) => `${item.time} — ${item.task} [${item.category}] [Priority: ${item.priority || "med"}]`)
        .join("\n");

      navigator.clipboard.writeText(formattedText).then(() => {
        showToast("Copied timeline to clipboard! 📋", "success");
      });
    });
  }

  if (icalBtn) {
    icalBtn.addEventListener("click", () => {
      if (!currentPlanData || currentPlanData.length === 0) return;
      const dateStr = currentSelectedDate.replace(/-/g, "");

      let icsContent = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//DayFlow Pro//SaaS Daily Planner//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
      ];

      currentPlanData.forEach((item) => {
        let hour = 9;
        let minute = 0;
        if (item.time) {
          const timeMatch = item.time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
          if (timeMatch) {
            hour = parseInt(timeMatch[1], 10);
            minute = parseInt(timeMatch[2], 10);
            const ampm = timeMatch[3];
            if (ampm) {
              if (ampm.toUpperCase() === "PM" && hour < 12) hour += 12;
              if (ampm.toUpperCase() === "AM" && hour === 12) hour = 0;
            }
          }
        }
        const startHourStr = String(hour).padStart(2, "0");
        const startMinStr = String(minute).padStart(2, "0");
        const endHourStr = String((hour + 1) % 24).padStart(2, "0");

        icsContent.push(
          "BEGIN:VEVENT",
          `UID:${item.id}@dayflow.ai`,
          `DTSTAMP:${dateStr}T000000Z`,
          `DTSTART:${dateStr}T${startHourStr}${startMinStr}00`,
          `DTEND:${dateStr}T${endHourStr}${startMinStr}00`,
          `SUMMARY:${item.task}`,
          `DESCRIPTION:Category: ${item.category || "General"}`,
          "STATUS:CONFIRMED",
          "END:VEVENT"
        );
      });
      icsContent.push("END:VCALENDAR");

      const blob = new Blob([icsContent.join("\r\n")], { type: "text/calendar;charset=utf-8" });
      const link = document.createElement("a");
      link.href = window.URL.createObjectURL(blob);
      link.download = `dayflow-schedule-${dateStr}.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Exported iCal (.ics) calendar file 📅", "success");
    });
  }

  // Voice Dictation
  if (voiceBtn) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      voiceBtn.addEventListener("click", () => {
        recognition.start();
      });

      recognition.onstart = () => {
        voiceBtn.classList.add("listening");
        if (voiceText) voiceText.textContent = "Listening...";
        showToast("Speak now to dictate tasks...", "info");
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (tasksInput) {
          tasksInput.value = tasksInput.value ? `${tasksInput.value}, ${transcript}` : transcript;
        }
        showToast(`Dictated: "${transcript}"`, "success");
      };

      recognition.onend = () => {
        voiceBtn.classList.remove("listening");
        if (voiceText) voiceText.textContent = "Voice Input";
      };
    }
  }

  // Global Keyboard Shortcuts
  if (tasksInput) {
    tasksInput.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleGenerate();
      }
      if (e.key === "Escape") {
        tasksInput.blur();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      if (document.activeElement !== tasksInput && document.activeElement !== chatInputText) {
        e.preventDefault();
        handleGenerate();
      }
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) {
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.isContentEditable)) {
        return;
      }
      e.preventDefault();
      window.dayflowAPI.undoLastAction();
    }
    if (e.key === "?" || (e.shiftKey && e.key === "/")) {
      if (document.activeElement !== tasksInput && document.activeElement !== chatInputText) {
        e.preventDefault();
        toggleShortcutsModal(true);
      }
    }
    if (e.altKey && (e.key === "t" || e.key === "T")) {
      e.preventDefault();
      const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
      applyTheme(currentTheme === "dark" ? "light" : "dark");
    }
    if (e.key === "Escape") {
      if (shortcutsModal && !shortcutsModal.classList.contains("hidden")) toggleShortcutsModal(false);
      if (taskModal && !taskModal.classList.contains("hidden")) taskModal.classList.add("hidden");
      if (newDayModal && !newDayModal.classList.contains("hidden")) newDayModal.classList.add("hidden");
    }
  });

  // Filter Pills Handler
  if (filterBar) {
    const filterPills = filterBar.querySelectorAll(".filter-pill");
    filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        filterPills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        const category = pill.getAttribute("data-category");
        const cards = document.querySelectorAll(".timeline-node-item");

        cards.forEach((card) => {
          if (category === "all" || card.classList.contains(`category-${category}`)) {
            card.style.display = "block";
          } else {
            card.style.display = "none";
          }
        });
      });
    });
  }

  // Submit Listener for Form or Generate Button
  if (form) {
    form.addEventListener("submit", handleGenerate);
  }
  if (generateBtn) {
    generateBtn.addEventListener("click", handleGenerate);
  }

  // Initialize App
  initTheme();
  initOnboarding();
  migrateLegacyStorage();
  switchSelectedDate(getTodayStr());
});
