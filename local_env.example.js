// Copy this file to `local_env.js` on your local machine (local_env.js is gitignored).
// Supports any OpenAI-compatible Chat Completions endpoint (e.g. Baidu Comate OneAPI, OpenAI, OpenRouter, etc.).
(function (global) {
  'use strict';
  global.__DIORAMA_LOCAL_ENV__ = {
    baseUrl: 'https://oneapi-comate.example.com/v1',
    model: 'gpt-6.2-sol',
    apiKey: '' // Paste your organization/test gateway key here locally (do NOT commit to git)
  };
})(typeof window !== 'undefined' ? window : globalThis);
