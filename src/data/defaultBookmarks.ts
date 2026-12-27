import type { BookmarkStore } from '../types/bookmark';

export const STORE_VERSION = 6;

export const QUICK_PICKS_CATEGORY = { id: 'cat-quick-picks', name: 'Quick Picks' };

const LEGACY_QUICK_PICKS_STARTER_IDS = new Set([
  'bm-qp-gmail',
  'bm-qp-github',
  'bm-qp-chatgpt',
  'bm-qp-gemini',
  'bm-qp-figma',
  'bm-qp-youtube',
]);

export function isLegacyQuickPickStarterId(id: string): boolean {
  return LEGACY_QUICK_PICKS_STARTER_IDS.has(id);
}

export const AI_CATEGORY = { id: 'cat-ai', name: 'AI' };

export const AI_STARTER_BOOKMARKS = [
  { id: 'bm-chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com', categoryId: 'cat-ai' },
  { id: 'bm-claude', name: 'Claude', url: 'https://claude.ai', categoryId: 'cat-ai' },
  { id: 'bm-gemini', name: 'Gemini', url: 'https://gemini.google.com', categoryId: 'cat-ai' },
  { id: 'bm-perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai', categoryId: 'cat-ai' },
  { id: 'bm-huggingface', name: 'Hugging Face', url: 'https://huggingface.co', categoryId: 'cat-ai' },
  { id: 'bm-v0', name: 'v0', url: 'https://v0.dev', categoryId: 'cat-ai' },
];

export const JOBS_CATEGORY = { id: 'cat-jobs', name: 'Job Portals' };

export const JOBS_STARTER_BOOKMARKS = [
  { id: 'bm-linkedin-jobs', name: 'LinkedIn', url: 'https://www.linkedin.com/jobs', categoryId: 'cat-jobs' },
  { id: 'bm-naukri', name: 'Naukri', url: 'https://www.naukri.com', categoryId: 'cat-jobs' },
  { id: 'bm-indeed', name: 'Indeed', url: 'https://in.indeed.com', categoryId: 'cat-jobs' },
  { id: 'bm-wellfound', name: 'Wellfound', url: 'https://wellfound.com/jobs', categoryId: 'cat-jobs' },
  { id: 'bm-internshala', name: 'Internshala', url: 'https://internshala.com', categoryId: 'cat-jobs' },
  { id: 'bm-glassdoor', name: 'Glassdoor', url: 'https://www.glassdoor.co.in', categoryId: 'cat-jobs' },
];

export const DEFAULT_BOOKMARKS: BookmarkStore = {
  version: STORE_VERSION,
  categories: [
    QUICK_PICKS_CATEGORY,
    AI_CATEGORY,
    { id: 'cat-productivity', name: 'Productivity' },
    { id: 'cat-development', name: 'Development' },
    JOBS_CATEGORY,
    { id: 'cat-design', name: 'Design & Inspiration' },
    { id: 'cat-daily', name: 'Daily & Media' },
  ],
  bookmarks: [
    // Productivity
    { id: 'bm-gmail', name: 'Gmail', url: 'https://mail.google.com', categoryId: 'cat-productivity' },
    { id: 'bm-notion', name: 'Notion', url: 'https://www.notion.so', categoryId: 'cat-productivity' },
    { id: 'bm-linear', name: 'Linear', url: 'https://linear.app', categoryId: 'cat-productivity' },
    { id: 'bm-calendar', name: 'Calendar', url: 'https://calendar.google.com', categoryId: 'cat-productivity' },
    { id: 'bm-drive', name: 'Drive', url: 'https://drive.google.com', categoryId: 'cat-productivity' },
    { id: 'bm-slack', name: 'Slack', url: 'https://slack.com', categoryId: 'cat-productivity' },

    // Development
    { id: 'bm-github', name: 'GitHub', url: 'https://github.com', categoryId: 'cat-development' },
    { id: 'bm-vercel', name: 'Vercel', url: 'https://vercel.com', categoryId: 'cat-development' },
    { id: 'bm-mdn', name: 'MDN Docs', url: 'https://developer.mozilla.org', categoryId: 'cat-development' },
    { id: 'bm-stackoverflow', name: 'Stack Overflow', url: 'https://stackoverflow.com', categoryId: 'cat-development' },
    { id: 'bm-npmjs', name: 'npm', url: 'https://www.npmjs.com', categoryId: 'cat-development' },
    { id: 'bm-codepen', name: 'CodePen', url: 'https://codepen.io', categoryId: 'cat-development' },

    // AI
    ...AI_STARTER_BOOKMARKS,

    // Job Portals
    ...JOBS_STARTER_BOOKMARKS,

    // Design & Inspiration
    { id: 'bm-figma', name: 'Figma', url: 'https://www.figma.com', categoryId: 'cat-design' },
    { id: 'bm-dribbble', name: 'Dribbble', url: 'https://dribbble.com', categoryId: 'cat-design' },
    { id: 'bm-layers', name: 'Layers', url: 'https://layers.to', categoryId: 'cat-design' },
    { id: 'bm-unsplash', name: 'Unsplash', url: 'https://unsplash.com', categoryId: 'cat-design' },
    { id: 'bm-lucide', name: 'Lucide', url: 'https://lucide.dev', categoryId: 'cat-design' },
    { id: 'bm-coolors', name: 'Coolors', url: 'https://coolors.co', categoryId: 'cat-design' },

    // Daily & Media
    { id: 'bm-youtube', name: 'YouTube', url: 'https://www.youtube.com', categoryId: 'cat-daily' },
    { id: 'bm-spotify', name: 'Spotify', url: 'https://open.spotify.com', categoryId: 'cat-daily' },
    { id: 'bm-reddit', name: 'Reddit', url: 'https://www.reddit.com', categoryId: 'cat-daily' },
    { id: 'bm-hn', name: 'Hacker News', url: 'https://news.ycombinator.com', categoryId: 'cat-daily' },
    { id: 'bm-x', name: 'X', url: 'https://x.com', categoryId: 'cat-daily' },
    { id: 'bm-linkedin', name: 'LinkedIn', url: 'https://www.linkedin.com', categoryId: 'cat-daily' },
  ],
};

export const EMPTY_BOOKMARKS: BookmarkStore = {
  version: STORE_VERSION,
  categories: [{ id: 'cat-general', name: 'General' }],
  bookmarks: [],
};
