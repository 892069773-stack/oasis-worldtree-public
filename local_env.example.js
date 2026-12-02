// Copy this file to `local_env.js` on your local machine (`local_env.js` is gitignored).
// Supports any OpenAI-compatible Chat Completions endpoint (e.g. OpenAI, OpenRouter, local vLLM, etc.).
// Static showcase deployments (GitHub Pages / Surge) run 100% standalone with built-in local fallback.
(function (global) {
  'use strict';
  global.__DIORAMA_LOCAL_ENV__ = {
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    apiKey: '' // Optional local gateway key (do NOT commit real keys to git)
  };
})(typeof window !== 'undefined' ? window : globalThis);
