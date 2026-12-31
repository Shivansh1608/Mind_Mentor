import { GoogleGenAI, HarmBlockThreshold, HarmCategory } from '@google/genai';
import { env } from '../config/env.js';

let clientInstance = null;
let mockGenerator = null;

export function setGeminiMock(fn) {
  mockGenerator = fn;
}

export function clearGeminiMock() {
  mockGenerator = null;
}

function getDirectGeminiKey() {
  const k = env.GEMINI_API_KEY;
  if (!k || k === 'your_gemini_api_key_here' || k.startsWith('sk-or-')) {
    return '';
  }
  return k;
}

function getOpenRouterKey() {
  if (env.OPENROUTER_API_KEY) return env.OPENROUTER_API_KEY;
  if (env.GEMINI_API_KEY?.startsWith('sk-or-')) return env.GEMINI_API_KEY;
  return '';
}

function getClient() {
  const key = getDirectGeminiKey();
  if (!key) return null;
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({ apiKey: key });
  }
  return clientInstance;
}

const DEFAULT_SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(err) {
  const status = err?.status || err?.code;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('timeout') || msg.includes('rate') || msg.includes('429') || msg.includes('503');
}

async function withTimeout(promise, timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`AI request timed out after ${timeoutMs}ms`);
      err.status = 504;
      reject(err);
    }, timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenRouter({
  apiKey,
  systemInstruction,
  contents,
  temperature,
  maxOutputTokens,
  responseMimeType,
  timeoutMs,
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const body = {
      model: env.OPENROUTER_MODEL,
      messages: [
        ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
        { role: 'user', content: contents },
      ],
      temperature,
      max_tokens: Math.max(Number(maxOutputTokens) || 600, 800),
      reasoning: { effort: 'minimal' },
    };
    if (responseMimeType === 'application/json') {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': env.CLIENT_ORIGINS[0] || 'http://localhost:5173',
        'X-Title': 'MindMentor',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const err = new Error(`OpenRouter HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) {
      return { ok: false, text: null, fallbackReason: 'EMPTY_OPENROUTER_RESPONSE' };
    }
    return { ok: true, text, fallbackReason: null };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateWithGemini({
  systemInstruction,
  contents,
  temperature = 0.5,
  maxOutputTokens = 450,
  responseMimeType,
  timeoutMs = env.GEMINI_TIMEOUT_MS,
  maxRetries = 2,
}) {
  if (mockGenerator) {
    return mockGenerator({ systemInstruction, contents, temperature, maxOutputTokens, responseMimeType });
  }

  const ai = getClient();
  const openRouterKey = getOpenRouterKey();

  if (!ai && !openRouterKey) {
    return { ok: false, text: null, fallbackReason: 'GEMINI_API_KEY_NOT_CONFIGURED' };
  }

  let lastError = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      if (ai) {
        const config = {
          systemInstruction,
          temperature,
          maxOutputTokens,
          safetySettings: DEFAULT_SAFETY_SETTINGS,
        };
        if (responseMimeType) {
          config.responseMimeType = responseMimeType;
        }

        const response = await withTimeout(
          ai.models.generateContent({
            model: env.GEMINI_MODEL,
            contents,
            config,
          }),
          timeoutMs
        );

        const text = typeof response?.text === 'string' ? response.text.trim() : '';
        if (!text) {
          return { ok: false, text: null, fallbackReason: 'EMPTY_GEMINI_RESPONSE' };
        }
        return { ok: true, text, fallbackReason: null };
      }

      return await callOpenRouter({
        apiKey: openRouterKey,
        systemInstruction,
        contents,
        temperature,
        maxOutputTokens,
        responseMimeType,
        timeoutMs,
      });
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isRetryableError(err)) {
        await sleep(300 * Math.pow(3, attempt));
        continue;
      }
      break;
    }
  }

  return {
    ok: false,
    text: null,
    fallbackReason: lastError?.message ? 'AI_API_ERROR' : 'AI_UNAVAILABLE',
  };
}

export async function generateStructuredJSON(options) {
  const result = await generateWithGemini({
    ...options,
    temperature: options.temperature ?? 0.35,
    maxOutputTokens: options.maxOutputTokens ?? 1200,
    responseMimeType: 'application/json',
  });

  if (!result.ok || !result.text) {
    return { ok: false, data: null, fallbackReason: result.fallbackReason };
  }

  try {
    const cleaned = result.text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    return { ok: true, data: parsed, fallbackReason: null };
  } catch {
    return { ok: false, data: null, fallbackReason: 'INVALID_GEMINI_JSON' };
  }
}
