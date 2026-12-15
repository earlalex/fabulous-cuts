// functions/feed.js
// Cloudflare Pages Function routing /feed directly to the dynamic RSS feed generator
export { onRequest } from './api/rss.js';
