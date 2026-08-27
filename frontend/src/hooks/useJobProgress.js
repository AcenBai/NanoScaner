import { useEffect, useState } from "react";
import request from "../api/request";

export function createJobId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `job-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function useBusyProgress(enabled, message = "处理中...") {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setPercent(0);
      return undefined;
    }
    setPercent(10);
    const timer = setInterval(() => {
      setPercent((current) => (current < 90 ? current + 3 : current));
    }, 350);
    return () => clearInterval(timer);
  }, [enabled]);

  return { percent: enabled ? percent : 0, message };
}

export function useJobProgress(jobId, enabled) {
  const [progress, setProgress] = useState({
    percent: 0,
    message: "准备中...",
    status: "pending"
  });

  useEffect(() => {
    if (!enabled || !jobId) {
      return undefined;
    }

    let cancelled = false;

    const tick = async () => {
      try {
        const response = await request.get(`/api/progress/${jobId}`);
        if (!cancelled) {
          setProgress(response.data);
        }
      } catch {
        if (!cancelled) {
          setProgress((current) => ({
            ...current,
            message: current.message || "等待后端进度..."
          }));
        }
      }
    };

    tick();
    const timer = setInterval(tick, 400);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [jobId, enabled]);

  return progress;
}
