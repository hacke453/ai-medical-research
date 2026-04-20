import { env } from "../config/env.js";

export const fetchJson = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.requestTimeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`HTTP ${response.status} for ${url}: ${detail.slice(0, 240)}`);
    }
    return response.json();
  } finally {
    clearTimeout(timeout);
  }
};

export const fetchText = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.requestTimeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`HTTP ${response.status} for ${url}: ${detail.slice(0, 240)}`);
    }
    return response.text();
  } finally {
    clearTimeout(timeout);
  }
};
