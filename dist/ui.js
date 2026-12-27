(() => {
  const noteInput = document.getElementById("note");
  const noteSizer = document.createElement("span");

  noteSizer.style.cssText = "position:fixed;visibility:hidden;white-space:pre;pointer-events:none";
  noteSizer.style.font = getComputedStyle(noteInput).font;
  document.body.append(noteSizer);
  function resizeNote() {
    noteSizer.textContent = noteInput.value || noteInput.placeholder;
    const maxWidth = noteInput.parentElement.clientWidth - 90;
    const width = Math.max(112, Math.min(maxWidth, Math.ceil(noteSizer.getBoundingClientRect().width) + 24));
    noteInput.style.width = `${width}px`;
  }
  noteInput.resizeToContent = resizeNote;
  noteInput.addEventListener("input", resizeNote);
  document.fonts?.addEventListener("loadingdone", resizeNote);
  resizeNote();

  function closeAll(except) {
    document.querySelectorAll(".custom-select.open").forEach((select) => {
      if (select !== except) select.classList.remove("open");
    });
  }

  const travelDate = document.getElementById("date");
  if (travelDate.value && !["2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03","2027-01-04","2027-01-05"].includes(travelDate.value)) travelDate.value = "";

  document.querySelectorAll(".custom-select").forEach((select) => {
    const input = document.getElementById(select.dataset.select);
    const trigger = select.querySelector(".select-trigger");
    const text = trigger.querySelector("span");
    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = !select.classList.contains("open");
      closeAll(select);
      select.classList.toggle("open", willOpen);
    });
    select.querySelectorAll("[data-value]").forEach((option) => option.addEventListener("click", (event) => {
      event.stopPropagation();
      input.value = option.dataset.value;
      text.textContent = option.dataset.label || option.dataset.value;
      select.querySelectorAll("[data-value]").forEach((item) => item.classList.toggle("selected", item === option));
      select.classList.remove("open");
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }));
    select.syncDisplay = () => {
      const selected = select.querySelector(`[data-value="${CSS.escape(input.value)}"]`);
      text.textContent = selected?.dataset.label || input.value;
      select.querySelectorAll("[data-value]").forEach((item) => item.classList.toggle("selected", item.dataset.value === input.value));
    };
    select.syncDisplay();
  });

  document.getElementById("save").addEventListener("click", () => {
    document.querySelectorAll(".custom-select").forEach((select) => select.syncDisplay());
  });
  const expenseList = document.getElementById("list");
  const dropIndicator = document.createElement("div");
  dropIndicator.className = "expense-drop-indicator";
  dropIndicator.hidden = true;
  document.body.append(dropIndicator);
  let gestureItem = null;
  let gesturePointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let longPressTimer = null;
  let dragging = false;
  let dragTarget = null;
  let dropAfter = false;
  let gestureMode = null;
  let previousTap = null;

  function closeRevealed(except) {
    document.querySelectorAll(".item.revealed").forEach((item) => {
      if (item !== except) item.classList.remove("revealed");
    });
  }

  function clearDropTarget() {
    dragTarget = null;
    dropIndicator.hidden = true;
  }

  function resetGesture() {
    clearTimeout(longPressTimer);
    longPressTimer = null;
    clearDropTarget();
    if (gestureItem) {
      gestureItem.classList.remove("dragging");
      gestureItem.style.transform = "";
    }
    gestureItem = null;
    gesturePointerId = null;
    gestureMode = null;
    dragging = false;
  }

  function beginDrag() {
    if (!gestureItem) return;
    dragging = true;
    gestureItem.classList.add("dragging");
    if (gestureMode === "pointer") {
      try { gestureItem.setPointerCapture?.(gesturePointerId); } catch {}
    }
    navigator.vibrate?.(18);
  }

  function startGesture(item, id, x, y, mode) {
    const wasRevealed = item.classList.contains("revealed");
    closeRevealed();
    if (wasRevealed) {
      previousTap = null;
      return false;
    }
    gestureItem = item;
    gesturePointerId = id;
    gestureMode = mode;
    startX = lastX = x;
    startY = lastY = y;
    longPressTimer = setTimeout(beginDrag, 480);
    return true;
  }

  function moveGesture(x, y, event) {
    lastX = x;
    lastY = y;
    const dx = lastX - startX;
    const dy = lastY - startY;
    if (!dragging) {
      if (Math.hypot(dx, dy) > 8) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
        if (gestureMode === "touch" && Math.abs(dx) > Math.abs(dy) && event.cancelable) {
          event.preventDefault();
        }
      }
      return;
    }
    event.preventDefault();
    gestureItem.style.transform = `translateY(${dy}px)`;
    const listRect = expenseList.getBoundingClientRect();
    if (lastY < listRect.top + 44) expenseList.scrollTop -= 9;
    if (lastY > listRect.bottom - 44) expenseList.scrollTop += 9;
    const items = [...expenseList.querySelectorAll(".item")];
    const sourceIndex = items.indexOf(gestureItem);
    const candidates = items.filter((item) => item !== gestureItem);
    const nearest = candidates.reduce((best, item) => {
      const rect = item.getBoundingClientRect();
      const distance = Math.abs(lastY - (rect.top + rect.height / 2));
      return !best || distance < best.distance ? { item, rect, distance } : best;
    }, null);
    clearDropTarget();
    if (nearest) {
      dropAfter = lastY > nearest.rect.top + nearest.rect.height / 2;
      const targetIndex = items.indexOf(nearest.item);
      const keepsOriginalPosition =
        (targetIndex === sourceIndex - 1 && dropAfter) ||
        (targetIndex === sourceIndex + 1 && !dropAfter);
      if (keepsOriginalPosition) return;
      dragTarget = nearest.item;
      const lineY = dropAfter ? nearest.rect.bottom + 4 : nearest.rect.top - 4;
      dropIndicator.style.left = `${nearest.rect.left + 12}px`;
      dropIndicator.style.top = `${lineY - 1}px`;
      dropIndicator.style.width = `${Math.max(0, nearest.rect.width - 24)}px`;
      dropIndicator.hidden = false;
    }
  }

  function handleExpenseTap(item, x, y, event) {
    const time = performance.now();
    const isDoubleTap = previousTap?.item === item && time - previousTap.time <= 350
      && Math.hypot(x - previousTap.x, y - previousTap.y) <= 24;
    previousTap = isDoubleTap ? null : { item, time, x, y };
    if (isDoubleTap) {
      event.preventDefault();
      editExpenseNote(item);
    }
  }

  function finishGesture(x, y, event) {
    const item = gestureItem;
    const target = dragTarget;
    const after = dropAfter;
    const dx = x - startX;
    const dy = y - startY;
    if (dragging) {
      previousTap = null;
      const sourceId = item.dataset.entryId;
      const targetId = target?.dataset.entryId;
      resetGesture();
      if (sourceId && targetId) window.reorderExpense?.(sourceId, targetId, after);
      return;
    }
    const isTap = gestureMode === "touch" && longPressTimer !== null && Math.hypot(dx, dy) <= 8;
    clearTimeout(longPressTimer);
    closeRevealed(item);
    if (dx < -32 && Math.abs(dx) > Math.abs(dy)) item.classList.add("revealed");
    if (dx > 32) item.classList.remove("revealed");
    resetGesture();
    if (isTap) handleExpenseTap(item, x, y, event);
    else previousTap = null;
  }

  expenseList.addEventListener("dblclick", (event) => {
    if (event.sourceCapabilities?.firesTouchEvents || event.target.closest(".item-actions, .expense-note-input")) return;
    const item = event.target.closest(".item:not(.revealed)");
    if (item) editExpenseNote(item);
  });

  expenseList.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") return;
    const item = event.target.closest(".item");
    if (!item || event.target.closest(".item-actions, .expense-note-input")) return;
    startGesture(item, event.pointerId, event.clientX, event.clientY, "pointer");
  });

  expenseList.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || gestureMode !== "pointer" || !gestureItem || event.pointerId !== gesturePointerId) return;
    moveGesture(event.clientX, event.clientY, event);
  }, { passive: false });

  expenseList.addEventListener("pointerup", (event) => {
    if (event.pointerType === "touch" || gestureMode !== "pointer" || !gestureItem || event.pointerId !== gesturePointerId) return;
    finishGesture(event.clientX, event.clientY, event);
  });

  expenseList.addEventListener("pointercancel", (event) => {
    if (event.pointerType !== "touch" && gestureMode === "pointer") resetGesture();
  });

  expenseList.addEventListener("touchstart", (event) => {
    const item = event.target.closest(".item");
    if (event.touches.length !== 1 || !item || event.target.closest(".item-actions, .expense-note-input")) {
      previousTap = null;
      if (gestureMode === "touch") resetGesture();
      return;
    }
    const touch = event.touches[0];
    startGesture(item, touch.identifier, touch.clientX, touch.clientY, "touch");
  }, { passive: true });

  expenseList.addEventListener("touchmove", (event) => {
    if (gestureMode !== "touch" || !gestureItem) return;
    const touch = [...event.touches].find((item) => item.identifier === gesturePointerId);
    if (touch) moveGesture(touch.clientX, touch.clientY, event);
  }, { passive: false });

  expenseList.addEventListener("touchend", (event) => {
    if (gestureMode !== "touch" || !gestureItem) return;
    const touch = [...event.changedTouches].find((item) => item.identifier === gesturePointerId);
    if (touch) finishGesture(touch.clientX, touch.clientY, event);
    else {
      previousTap = null;
      resetGesture();
    }
  }, { passive: false });

  expenseList.addEventListener("touchcancel", () => {
    previousTap = null;
    if (gestureMode === "touch") resetGesture();
  });
  expenseList.addEventListener("scroll", () => {
    previousTap = null;
    closeRevealed();
  }, { passive: true });
  expenseList.addEventListener("contextmenu", (event) => {
    if (event.target.closest(".item") && !event.target.closest(".expense-note-input")) event.preventDefault();
  });
  document.addEventListener("pointerdown", (event) => {
    const activeElement = document.activeElement;
    if (activeElement?.matches(".expense-note-input") && event.target !== activeElement) activeElement.blur();
    const clearExpenses = document.getElementById("clear-expenses");
    if (!event.target.closest("#clear-expenses") && clearExpenses.dataset.confirming === "true") {
      clearExpenses.dataset.confirming = "false";
      clearExpenses.textContent = "清空";
      clearExpenses.classList.remove("confirming");
    }
  }, true);
  document.addEventListener("click", (event) => {
    closeAll();
    const clearExpenses = document.getElementById("clear-expenses");
    if (!event.target.closest("#clear-expenses") && clearExpenses.dataset.confirming === "true") {
      clearExpenses.dataset.confirming = "false";
      clearExpenses.textContent = "清空";
      clearExpenses.classList.remove("confirming");
    }
    if (event.target.closest(".item-actions") || !event.target.closest(".item.revealed")) closeRevealed();
  });
})();
