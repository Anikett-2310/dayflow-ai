document.addEventListener("DOMContentLoaded", () => {
  // Key DOM Elements (Supports original and updated ID selectors)
  const form = document.getElementById("planner-form");
  const tasksInput = document.getElementById("tasks-input") || document.getElementById("tasksInput");
  const generateBtn = document.getElementById("generateBtn") || document.getElementById("submit-btn");
  const outputDiv = document.getElementById("schedule-output") || document.getElementById("timeline");
  const primaryTimelineDiv = document.getElementById("timeline");

  const clearBtn = document.getElementById("clearBtn");
  const copyBtn = document.getElementById("copyBtn");
  const filterBar = document.getElementById("filterBar");
  const skeletonLoader = document.getElementById("skeletonLoader");
  const templateChips = document.querySelectorAll(".chip-btn");

  let currentPlanData = [];

  // ==========================================
  // LocalStorage Persistence & Restoration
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
      localStorage.setItem("currentTasks", promptText);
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

  // ==========================================
  // Render Helpers (UI States)
  // ==========================================
  function renderEmptyState() {
    const emptyHtml = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
        </div>
        <div class="empty-title">Your day is a clean slate</div>
        <div class="empty-subtitle">Type your tasks above or pick a preset template, then click "Generate Schedule".</div>
      </div>
    `;
    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = emptyHtml;
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = emptyHtml;

    if (filterBar) filterBar.classList.add("hidden");
    if (copyBtn) copyBtn.classList.add("hidden");
  }

  function renderTimelineCards(planItems) {
    if (!planItems || planItems.length === 0) {
      renderEmptyState();
      return;
    }

    let cardsHtml = "";
    planItems.forEach((item) => {
      const category = (item.category || "personal").toLowerCase();
      const time = item.time || "";
      const task = item.task || "";

      cardsHtml += `
        <div class="timeline-card category-${category}" data-category="${category}">
          <div class="card-left">
            <span class="time-badge">${escapeHtml(time)}</span>
            <span class="task-text">${escapeHtml(task)}</span>
          </div>
          <span class="category-badge">${escapeHtml(category)}</span>
        </div>
      `;
    });

    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = cardsHtml;
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = cardsHtml;

    if (filterBar) filterBar.classList.remove("hidden");
    if (copyBtn) copyBtn.classList.remove("hidden");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ==========================================
  // Generate Schedule API Handler
  // ==========================================
  async function handleGenerate(e) {
    if (e) e.preventDefault();
    if (!tasksInput) return;

    const tasks = tasksInput.value.trim();
    if (!tasks) {
      alert("Please enter some tasks or choose a preset template first!");
      return;
    }

    // Show Skeleton Loader State
    if (skeletonLoader) skeletonLoader.classList.remove("hidden");
    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = "";
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = "";
    if (filterBar) filterBar.classList.add("hidden");
    if (copyBtn) copyBtn.classList.add("hidden");

    // Disable button state during request
    if (generateBtn) {
      generateBtn.disabled = true;
      generateBtn.style.opacity = "0.7";
    }

    try {
      const response = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks }),
      });

      const data = await response.json();

      if (skeletonLoader) skeletonLoader.classList.add("hidden");

      if (data.error) {
        renderErrorState(data.error);
        return;
      }

      if (data.plan && Array.isArray(data.plan)) {
        currentPlanData = data.plan;
        savePlanToStorage(currentPlanData, tasks);
        renderTimelineCards(currentPlanData);
      } else if (typeof data.plan === "string") {
        if (primaryTimelineDiv) primaryTimelineDiv.innerText = data.plan;
      } else {
        renderErrorState("Unexpected response format from server.");
      }

    } catch (err) {
      console.error("API error:", err);
      if (skeletonLoader) skeletonLoader.classList.add("hidden");
      renderErrorState("Failed to generate plan. Please check backend server connection.");
    } finally {
      if (generateBtn) {
        generateBtn.disabled = false;
        generateBtn.style.opacity = "1";
      }
    }
  }

  function renderErrorState(message) {
    const errorHtml = `
      <div class="error-card">
        <strong>⚠️ Generation Error:</strong> ${escapeHtml(message)}
      </div>
    `;
    if (primaryTimelineDiv) primaryTimelineDiv.innerHTML = errorHtml;
    if (outputDiv && outputDiv !== primaryTimelineDiv) outputDiv.innerHTML = errorHtml;
  }

  // ==========================================
  // Preset Chips Listener
  // ==========================================
  templateChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const templateText = chip.getAttribute("data-template");
      if (templateText && tasksInput) {
        tasksInput.value = templateText;
        tasksInput.focus();
      }
    });
  });

  // ==========================================
  // Clear Schedule Listener
  // ==========================================
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (confirm("Clear current schedule and task input?")) {
        clearPlanStorage();
        if (tasksInput) tasksInput.value = "";
        currentPlanData = [];
        renderEmptyState();
      }
    });
  }

  // ==========================================
  // Copy Schedule to Clipboard
  // ==========================================
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      if (!currentPlanData || currentPlanData.length === 0) return;

      const formattedText = currentPlanData
        .map((item) => `${item.time} — ${item.task} [${item.category}]`)
        .join("\n");

      navigator.clipboard.writeText(formattedText).then(() => {
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = `✓ Copied!`;
        setTimeout(() => {
          copyBtn.innerHTML = originalText;
        }, 2000);
      }).catch(err => {
        console.error("Clipboard copy error:", err);
      });
    });
  }

  // ==========================================
  // Interactive Category Filter Pills
  // ==========================================
  if (filterBar) {
    const filterPills = filterBar.querySelectorAll(".filter-pill");
    filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        filterPills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");

        const category = pill.getAttribute("data-category");
        const cards = document.querySelectorAll(".timeline-card");

        cards.forEach((card) => {
          if (category === "all" || card.getAttribute("data-category") === category) {
            card.style.display = "flex";
          } else {
            card.style.display = "none";
          }
        });
      });
    });
  }

  // Bind Form / Button Submit
  if (form) {
    form.addEventListener("submit", handleGenerate);
  } else if (generateBtn) {
    generateBtn.addEventListener("click", handleGenerate);
  }

  // Initialize state from LocalStorage on load
  restoreSavedPlan();
});
