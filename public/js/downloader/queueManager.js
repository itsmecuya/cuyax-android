// queueManager.js — Persistent Download Queue & Concurrency Orchestrator
export const QUEUE_STORAGE_KEY = "cuyax_dl_queue_v1";

export function formatBytesCompact(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = n;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 || idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatEta(seconds) {
  const s = Number(seconds);
  if (!Number.isFinite(s) || s < 0) return "";
  if (s < 60) return `${Math.max(1, Math.round(s))}s`;
  const mins = Math.floor(s / 60);
  const rem = Math.round(s % 60);
  if (mins < 60) return `${mins}m ${rem}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function computeEtaSeconds(bytesLoaded, contentLength, speedBps) {
  if (!contentLength || contentLength <= 0 || !speedBps || speedBps <= 0) {
    return null;
  }
  const remaining = Math.max(0, contentLength - bytesLoaded);
  if (remaining === 0) return 0;
  return remaining / speedBps;
}

class DownloadQueueManager {
  constructor() {
    this.tasks = new Map();
    this.runtimeRunners = new Map();
    this.controllers = new Map();
    this.activeSlotIds = new Set();
    this.waiters = [];
    this.subscribers = new Set();
    this.recoveredCount = 0;
    this._loaded = false;
  }

  _storageAvailable() {
    return typeof localStorage !== "undefined";
  }

  _getMaxConcurrent() {
    if (!this._storageAvailable()) return 1;
    const val = parseInt(localStorage.getItem("mori_concurrent") || "1", 10);
    return Number.isFinite(val) ? Math.max(1, Math.min(5, val)) : 1;
  }

  loadFromStorage() {
    if (this._loaded) return this.recoveredCount;
    this._loaded = true;
    if (!this._storageAvailable()) return 0;

    try {
      const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (!raw) return 0;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return 0;

      let recovered = 0;
      for (const item of list) {
        if (!item || !item.id || !item.url) continue;
        // Never keep finished/cancelled clutter across restarts
        if (item.status === "completed" || item.status === "cancelled") continue;

        const normalizedStatus =
          item.status === "downloading" || item.status === "queued"
            ? "paused"
            : item.status || "paused";
        if (item.status === "downloading" || item.status === "queued") {
          recovered++;
        }
        this.tasks.set(item.id, {
          ...item,
          status: normalizedStatus,
          speedBps: 0,
          etaSeconds: null,
        });
      }
      this.recoveredCount = recovered;
      this.persist();
      return recovered;
    } catch {
      return 0;
    }
  }

  persist() {
    if (!this._storageAvailable()) return;
    try {
      const serializable = Array.from(this.tasks.values())
        .filter((t) => t.status !== "completed" && t.status !== "cancelled")
        .map(({ ...rest }) => rest);
      if (serializable.length === 0) {
        localStorage.removeItem(QUEUE_STORAGE_KEY);
      } else {
        localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(serializable));
      }
    } catch {
      // ignore storage quota errors
    }
  }

  subscribe(fn) {
    if (typeof fn !== "function") return () => {};
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  _emit(task = null) {
    this.persist();
    for (const fn of this.subscribers) {
      try {
        fn(this.getTasks(), task);
      } catch {}
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("cuyax_queue_updated", {
          detail: { activeCount: this.getActiveCount(), totalCount: this.tasks.size },
        }),
      );
    }
  }

  getTasks() {
    this.loadFromStorage();
    return Array.from(this.tasks.values());
  }

  getTask(id) {
    this.loadFromStorage();
    return this.tasks.get(id) || null;
  }

  getActiveCount() {
    this.loadFromStorage();
    let count = 0;
    for (const task of this.tasks.values()) {
      if (task.status === "queued" || task.status === "downloading") count++;
    }
    return count;
  }

  getRunningCount() {
    return this.activeSlotIds.size;
  }

  getQueuedCount() {
    return this.waiters.length;
  }

  _sortWaiters() {
    this.waiters.sort((a, b) => {
      const taskA = this.tasks.get(a.id);
      const taskB = this.tasks.get(b.id);
      const prioA = taskA?.priority === "high" ? 0 : 1;
      const prioB = taskB?.priority === "high" ? 0 : 1;
      if (prioA !== prioB) return prioA - prioB;
      return a.enqueuedAt - b.enqueuedAt;
    });
  }

  _drainQueue() {
    const max = this._getMaxConcurrent();
    this._sortWaiters();
    while (this.activeSlotIds.size < max && this.waiters.length > 0) {
      const waiter = this.waiters.shift();
      waiter.cleanupAbort?.();
      const task = this.tasks.get(waiter.id);
      if (
        waiter.signal?.aborted ||
        !task ||
        task.status === "paused" ||
        task.status === "cancelled"
      ) {
        waiter.reject(
          new Error(String(waiter.signal?.reason || task?.status || "Cancelled")),
        );
        continue;
      }
      this.activeSlotIds.add(waiter.id);
      task.status = "downloading";
      task.updatedAt = Date.now();
      this._emit(task);
      waiter.resolve(true);
    }
  }

  async acquireSlot(id, signal = null) {
    this.loadFromStorage();
    if (signal?.aborted) {
      throw new Error(String(signal.reason || "Aborted"));
    }
    if (this.activeSlotIds.has(id)) {
      return true;
    }

    // Clear any stale waiter for the same id
    this.waiters = this.waiters.filter((w) => {
      if (w.id === id) {
        w.cleanupAbort?.();
        return false;
      }
      return true;
    });

    const max = this._getMaxConcurrent();
    const task = this.tasks.get(id);
    if (this.activeSlotIds.size < max && this.waiters.length === 0) {
      this.activeSlotIds.add(id);
      if (task && task.status !== "downloading") {
        task.status = "downloading";
        task.updatedAt = Date.now();
        this._emit(task);
      }
      return true;
    }

    if (task) {
      task.status = "queued";
      task.updatedAt = Date.now();
      this._emit(task);
    }

    return new Promise((resolve, reject) => {
      const waiter = {
        id,
        signal,
        resolve,
        reject,
        enqueuedAt: Date.now(),
        cleanupAbort: null,
      };
      if (signal && typeof signal.addEventListener === "function") {
        const onAbort = () => {
          this.waiters = this.waiters.filter((w) => w !== waiter);
          reject(new Error(String(signal.reason || "Aborted")));
          this._drainQueue();
        };
        signal.addEventListener("abort", onAbort, { once: true });
        waiter.cleanupAbort = () => {
          signal.removeEventListener?.("abort", onAbort);
        };
      }
      this.waiters.push(waiter);
      this._sortWaiters();
      this._drainQueue();
    });
  }

  releaseSlot(id) {
    const hadActive = this.activeSlotIds.delete(id);
    const removedWaiters = [];
    this.waiters = this.waiters.filter((w) => {
      if (w.id === id) {
        removedWaiters.push(w);
        return false;
      }
      return true;
    });
    for (const w of removedWaiters) {
      w.cleanupAbort?.();
      try {
        w.reject(new Error("Released"));
      } catch {}
    }
    this._drainQueue();
    return hadActive;
  }

  promoteTask(id) {
    const task = this.tasks.get(id);
    if (!task) return false;
    task.priority = "high";
    task.updatedAt = Date.now();
    const waiter = this.waiters.find((w) => w.id === id);
    if (waiter) {
      waiter.enqueuedAt = 0;
    }
    this._sortWaiters();
    this._emit(task);
    this._drainQueue();
    return true;
  }

  hasActiveDuplicate(url, type = "") {
    this.loadFromStorage();
    const targetUrl = String(url || "").trim();
    const targetType = String(type || "").trim();
    for (const task of this.tasks.values()) {
      if (
        (task.status === "queued" || task.status === "downloading") &&
        task.url === targetUrl &&
        String(task.type || "").trim() === targetType
      ) {
        return task;
      }
    }
    return null;
  }

  registerTask({
    id,
    url,
    sourceUrl = "",
    type = "",
    title = "CUYAX Media",
    platform = "Media",
    priority = "normal",
    meta = {},
    runner = null,
    initialStatus = "downloading",
  }) {
    this.loadFromStorage();
    const taskId =
      id || `dl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const controller = new AbortController();
    this.controllers.set(taskId, controller);
    if (typeof runner === "function") {
      this.runtimeRunners.set(taskId, runner);
    }

    const task = {
      id: taskId,
      url,
      sourceUrl: sourceUrl || url,
      type: type || "",
      title: title || "CUYAX Media",
      platform: platform || "Media",
      priority: priority === "high" ? "high" : "normal",
      status: initialStatus,
      progress: 0,
      bytesLoaded: 0,
      contentLength: 0,
      speedBps: 0,
      etaSeconds: null,
      statusText: "",
      error: null,
      meta: meta || {},
      updatedAt: Date.now(),
    };

    this.tasks.set(taskId, task);
    this._emit(task);
    return { task, signal: controller.signal };
  }

  getSignal(id) {
    return this.controllers.get(id)?.signal || null;
  }

  updateTaskProgress(
    id,
    { progress, bytesLoaded, contentLength, speedBps, statusText } = {},
  ) {
    const task = this.tasks.get(id);
    if (!task) return null;
    if (typeof progress === "number" && Number.isFinite(progress)) {
      task.progress = Math.min(100, Math.max(0, Math.round(progress)));
    }
    if (typeof bytesLoaded === "number" && Number.isFinite(bytesLoaded)) {
      task.bytesLoaded = bytesLoaded;
    }
    if (typeof contentLength === "number" && Number.isFinite(contentLength)) {
      task.contentLength = contentLength;
    }
    if (typeof speedBps === "number" && Number.isFinite(speedBps)) {
      task.speedBps = speedBps;
    }
    task.etaSeconds = computeEtaSeconds(
      task.bytesLoaded,
      task.contentLength,
      task.speedBps,
    );
    if (typeof statusText === "string") {
      task.statusText = statusText;
    }
    task.updatedAt = Date.now();
    this._emit(task);
    return task;
  }

  markCompleted(id) {
    const task = this.tasks.get(id);
    if (!task) {
      this.releaseSlot(id);
      return;
    }
    task.status = "completed";
    task.progress = 100;
    task.speedBps = 0;
    task.etaSeconds = 0;
    task.updatedAt = Date.now();
    this.controllers.delete(id);
    this.runtimeRunners.delete(id);
    this._emit(task);
    this.tasks.delete(id);
    this.persist();
    this.releaseSlot(id);
  }

  markFailed(id, errorMsg = "Download failed") {
    const task = this.tasks.get(id);
    if (!task) {
      this.releaseSlot(id);
      return;
    }
    task.status = "failed";
    task.error = errorMsg;
    task.speedBps = 0;
    task.etaSeconds = null;
    task.updatedAt = Date.now();
    this.controllers.delete(id);
    this._emit(task);
    this.releaseSlot(id);
  }

  pauseTask(id) {
    const task = this.tasks.get(id);
    if (!task) return false;
    if (task.status !== "downloading" && task.status !== "queued") return false;
    task.status = "paused";
    task.speedBps = 0;
    task.etaSeconds = null;
    task.updatedAt = Date.now();
    const ctrl = this.controllers.get(id);
    if (ctrl) {
      try {
        ctrl.abort("paused");
      } catch {}
    }
    this.releaseSlot(id);
    this._emit(task);
    return true;
  }

  async resumeTask(id, fallbackExecutor = null) {
    const task = this.tasks.get(id);
    if (!task) return false;
    if (task.status !== "paused" && task.status !== "failed") return false;
    const runner = this.runtimeRunners.get(id) || fallbackExecutor;
    if (typeof runner !== "function") return false;

    const controller = new AbortController();
    this.controllers.set(id, controller);
    task.status = "downloading";
    task.error = null;
    task.updatedAt = Date.now();
    this._emit(task);

    try {
      await runner(task, controller.signal);
      return true;
    } catch {
      return false;
    }
  }

  async retryTask(id, fallbackExecutor = null) {
    const task = this.tasks.get(id);
    if (!task) return false;
    task.progress = 0;
    task.bytesLoaded = 0;
    task.error = null;
    task.priority = "high";
    task.status = "paused";
    return this.resumeTask(id, fallbackExecutor);
  }

  cancelTask(id) {
    const task = this.tasks.get(id);
    if (!task) {
      this.releaseSlot(id);
      return false;
    }
    task.status = "cancelled";
    task.updatedAt = Date.now();
    const ctrl = this.controllers.get(id);
    if (ctrl) {
      try {
        ctrl.abort("cancelled");
      } catch {}
    }
    this.controllers.delete(id);
    this.runtimeRunners.delete(id);
    this._emit(task);
    this.tasks.delete(id);
    this.persist();
    this.releaseSlot(id);
    return true;
  }

  dismissTask(id) {
    const ctrl = this.controllers.get(id);
    if (ctrl) {
      try {
        ctrl.abort("cancelled");
      } catch {}
    }
    this.controllers.delete(id);
    this.runtimeRunners.delete(id);
    this.tasks.delete(id);
    this.releaseSlot(id);
    this._emit(null);
  }

  cancelAll() {
    for (const id of Array.from(this.tasks.keys())) {
      this.cancelTask(id);
    }
  }
}

export const downloadQueue = new DownloadQueueManager();
