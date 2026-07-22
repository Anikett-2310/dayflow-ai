/* ==========================================================================
   DayFlow AI — Commercial SaaS Frontend Logic (Version 1.0 Release)
   Features: Progressive SSE Streaming, Voice Input, Calendar Export, Charts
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

  // State Management
  let currentPlanData = [];
  let activeAbortController = null;

  // ==========================================
  // 1. Pure JS Canvas Confetti Engine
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
  // 2. Animated KPI Number Counter Engine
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
  // 3. Toast Notification Engine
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

  // ==========================================
  // 4. Onboarding & Shortcuts Modal Manager
  // ==========================================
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
  // 5. Dark / Light Theme Manager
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
  // 6. LocalStorage Persistence & Restoration
  // ==========================================
  function restoreSavedPlan() {
    try {
      const savedTasks = localStorage.getItem("currentTasks");
      if (savedTasks && tasksInput) {
        tasksInput.value = savedTasks;
      }

      const savedPlanJson = localStorage.getItem("currentPlan");
      if (savedPlanJson) {
        const parsedPlan = JSON.parse(savedPlanJson);
        if (Array.isArray(parsedPlan) && parsedPlan.length > 0) {
          currentPlanData = parsedPlan;
          renderTimelineCards(currentPlanData);
          updateDashboard(currentPlanData);
        } else {
          renderEmptyState();
        }
      } else {
        renderEmptyState();
      }
    } catch (err) {
      console.error("Error reading from localStorage:", err);
      renderEmptyState();
    }
  }

  function savePlanToStorage(planArray, promptText) {
    try {
      localStorage.setItem("currentPlan", JSON.stringify(planArray));
      if (promptText !== undefined) {
        localStorage.setItem("currentTasks", promptText);
      }
    } catch (err) {
      console.error("Error writing to localStorage:", err);
    }
  }

  function clearPlanStorage() {
    try {
      localStorage.removeItem("currentPlan");
      localStorage.removeItem("currentTasks");
    } catch (err) {
      console.error("Error clearing localStorage:", err);
    }
  }

  function saveDailyScoreHistory(score) {
    try {
      const today = new Date().toISOString().slice(0, 10);
      let history = JSON.parse(localStorage.getItem("dailyScoresHistory") || "{}");
      history[today] = score;
      localStorage.setItem("dailyScoresHistory", JSON.stringify(history));
    } catch (err) {}
  }

  // ==========================================
  // 7. Dual HTML5 Canvas API Charts
  // ==========================================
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

  function renderWeeklyBarChart() {
    const canvas = document.getElementById("weeklyBarChart");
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

    const isDark = (document.documentElement.getAttribute("data-theme") || "dark") === "dark";
    const history = JSON.parse(localStorage.getItem("dailyScoresHistory") || "{}");

    const days = [];
    const scores = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      days.push(dayName);
      scores.push(history[dateStr] || (i === 0 && currentPlanData.length > 0 ? calculateScore(currentPlanData) : Math.floor(Math.random() * 30 + 50)));
    }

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
      const bHeight = (score / 100) * chartHeight;
      const y = chartBottom - bHeight;

      if (idx === 6) {
        ctx.fillStyle = isDark ? "#60A5FA" : "#2563EB";
      } else {
        ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)";
      }

      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, bHeight, [4, 4, 0, 0]);
      ctx.fill();

      ctx.fillStyle = idx === 6 ? (isDark ? "#FAFAFA" : "#111827") : (isDark ? "#A3A3A3" : "#6B7280");
      ctx.font = idx === 6 ? "700 10px Inter" : "500 10px Inter";
      ctx.textAlign = "center";
      ctx.fillText(days[idx], x + barWidth / 2, chartBottom + 16);
    });
  }

  function calculateScore(planItems) {
    if (!planItems || planItems.length === 0) return 0;
    const total = planItems.length;
    const completed = planItems.filter((i) => i.completed).length;
    return Math.min(100, Math.round((completed / total) * 100));
  }

  // ==========================================
  // 8. Dashboard Metrics Controller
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
    renderWeeklyBarChart();
  }

  // ==========================================
  // 9. Timeline Card Renderer
  // ==========================================
  function renderEmptyState() {
    const emptyHtml = `
      <div class="empty-state">
        <div class="empty-icon">✨</div>
        <div class="empty-title">Ready to organize your day?</div>
        <div class="empty-subtitle">Describe your tasks above and let AI optimize your schedule.</div>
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

    const categoryIcons = {
      work: "💼",
      study: "📚",
      health: "🧘",
      personal: "🏡",
      leisure: "☕",
    };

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
            <input type="checkbox" class="subtask-checkbox" data-task-idx="${index}" data-sub-idx="${stIdx}" ${isSubChecked}>
            <span>${escapeHtml(st)}</span>
          </div>
        `;
      });

      cardsHtml += `
        <div class="timeline-node-item category-${category}">
          <div class="node-circle" title="Node ${index + 1}">
            <div class="node-circle-inner"></div>
          </div>

          <div class="timeline-card-v2 category-${category} ${isCompleted}" data-category="${category}" data-index="${index}">
            <div class="card-main-row">
              <div class="card-left-content">
                <input type="checkbox" class="task-checkbox" data-index="${index}" ${isChecked} title="Toggle task completion">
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
                <button type="button" class="btn-collapse-toggle" data-index="${index}" title="Toggle subtasks & details">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
              </div>
            </div>

            <div class="card-details-collapsible" id="details-${index}">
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
        const idx = parseInt(e.target.getAttribute("data-index"), 10);
        if (!isNaN(idx) && currentPlanData[idx]) {
          currentPlanData[idx].completed = e.target.checked;
          savePlanToStorage(currentPlanData);

          const parentCard = e.target.closest(".timeline-card-v2");
          if (parentCard) {
            if (e.target.checked) {
              parentCard.classList.add("completed");
            } else {
              parentCard.classList.remove("completed");
            }
          }

          updateDashboard(currentPlanData);

          const totalCount = currentPlanData.length;
          const completedCount = currentPlanData.filter((i) => i.completed).length;

          if (e.target.checked && completedCount === totalCount && totalCount > 0) {
            triggerConfetti();
            showToast("🎉 All tasks completed today! Perfect Flow!", "success", 4000);
          }
        }
      });
    });
  }

  function bindSubtaskCheckboxes() {
    const subCheckboxes = document.querySelectorAll(".subtask-checkbox");
    subCheckboxes.forEach((scb) => {
      scb.addEventListener("change", (e) => {
        const taskIdx = parseInt(e.target.getAttribute("data-task-idx"), 10);
        const subIdx = parseInt(e.target.getAttribute("data-sub-idx"), 10);

        if (!isNaN(taskIdx) && currentPlanData[taskIdx]) {
          if (!currentPlanData[taskIdx].subtaskStates) {
            currentPlanData[taskIdx].subtaskStates = {};
          }
          currentPlanData[taskIdx].subtaskStates[subIdx] = e.target.checked;
          savePlanToStorage(currentPlanData);

          const subItemDiv = e.target.closest(".subtask-item");
          if (subItemDiv) {
            if (e.target.checked) {
              subItemDiv.classList.add("completed");
            } else {
              subItemDiv.classList.remove("completed");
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

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ==========================================
  // 10. Generate Schedule Handler (Streaming & Fallback)
  // ==========================================
  async function handleGenerate(e) {
    if (e) e.preventDefault();
    if (!tasksInput) return;

    const tasks = tasksInput.value.trim();
    if (!tasks) {
      showToast("Please enter some tasks or select a preset template first!", "error");
      return;
    }

    if (skeletonLoader) skeletonLoader.classList.remove("hidden");
    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = "";
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = "";
    if (filterBar) filterBar.classList.add("hidden");
    if (copyBtn) copyBtn.classList.add("hidden");
    if (icalBtn) icalBtn.classList.add("hidden");

    if (generateBtn) {
      generateBtn.disabled = true;
      generateBtn.style.opacity = "0.7";
    }

    if (cancelStreamBtn) cancelStreamBtn.classList.remove("hidden");
    activeAbortController = new AbortController();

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
              currentPlanData = parsedObj.plan;
              savePlanToStorage(currentPlanData, tasks);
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
                  currentPlanData = parsedObj.plan;
                  savePlanToStorage(currentPlanData, tasks);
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
          currentPlanData = data.plan;
          savePlanToStorage(currentPlanData, tasks);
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
  // 11. Event Listeners & Binding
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
      if (confirm("Clear current schedule and task input?")) {
        clearPlanStorage();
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
      const now = new Date();
      const dateStr = now.toISOString().replace(/-|:|\.\d+/g, "").slice(0, 8);

      let icsContent = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//DayFlow Pro//SaaS Daily Planner//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
      ];

      currentPlanData.forEach((item, idx) => {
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
          `UID:dayflow-${dateStr}-${idx}@dayflow.ai`,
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

  // Global Keyboard Shortcuts (Ctrl + Enter to Submit, Esc to Blur)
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
      if (document.activeElement !== tasksInput) {
        e.preventDefault();
        handleGenerate();
      }
    }
    if (e.key === "?" || (e.shiftKey && e.key === "/")) {
      if (document.activeElement !== tasksInput) {
        e.preventDefault();
        toggleShortcutsModal(true);
      }
    }
    if (e.altKey && (e.key === "t" || e.key === "T")) {
      e.preventDefault();
      const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
      applyTheme(currentTheme === "dark" ? "light" : "dark");
    }
    if (e.key === "Escape" && shortcutsModal && !shortcutsModal.classList.contains("hidden")) {
      toggleShortcutsModal(false);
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

  // Initialize Theme, Onboarding, and Restore Saved State
  initTheme();
  initOnboarding();
  restoreSavedPlan();
});
