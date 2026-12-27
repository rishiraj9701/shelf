import type { Category } from '../types/bookmark';

export interface CuratedApp {
  name: string;
  url: string;
}

/**
 * Returns a canonical URL key (hostname without www + pathname without trailing slash)
 * so duplicates like `https://figma.com/` and `https://www.figma.com` match cleanly.
 */
export function getDuplicateKey(rawUrl: string): string {
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    const parsed = new URL(withProtocol);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const path = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}`;
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

function dedupeApps(apps: CuratedApp[]): CuratedApp[] {
  const seen = new Set<string>();
  const result: CuratedApp[] = [];
  for (const app of apps) {
    const key = getDuplicateKey(app.url);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(app);
    }
  }
  return result;
}

export const CURATED_CATALOG: Record<string, CuratedApp[]> = {
  'cat-development': dedupeApps([
    { name: 'GitHub', url: 'https://github.com' },
    { name: 'Vercel', url: 'https://vercel.com' },
    { name: 'MDN Docs', url: 'https://developer.mozilla.org' },
    { name: 'Stack Overflow', url: 'https://stackoverflow.com' },
    { name: 'npm', url: 'https://www.npmjs.com' },
    { name: 'CodePen', url: 'https://codepen.io' },
    { name: 'Supabase', url: 'https://supabase.com' },
    { name: 'Neon', url: 'https://neon.tech' },
    { name: 'Prisma', url: 'https://www.prisma.io' },
    { name: 'Railway', url: 'https://railway.app' },
    { name: 'Render', url: 'https://render.com' },
    { name: 'Netlify', url: 'https://www.netlify.com' },
    { name: 'Cloudflare', url: 'https://www.cloudflare.com' },
    { name: 'Docker Hub', url: 'https://hub.docker.com' },
    { name: 'Postman', url: 'https://www.postman.com' },
    { name: 'Tailwind CSS', url: 'https://tailwindcss.com' },
    { name: 'Shadcn UI', url: 'https://ui.shadcn.com' },
    { name: 'Next.js Docs', url: 'https://nextjs.org/docs' },
    { name: 'React Docs', url: 'https://react.dev' },
    { name: 'TypeScript Docs', url: 'https://www.typescriptlang.org/docs' },
    { name: 'LeetCode', url: 'https://leetcode.com' },
    { name: 'CodeSandbox', url: 'https://codesandbox.io' },
    { name: 'StackBlitz', url: 'https://stackblitz.com' },
    { name: 'GitLab', url: 'https://gitlab.com' },
    { name: 'AWS Console', url: 'https://console.aws.amazon.com' },
    { name: 'Firebase', url: 'https://firebase.google.com' },
    { name: 'Vite', url: 'https://vite.dev' },
    { name: 'Bun', url: 'https://bun.sh' },
    { name: 'Node.js', url: 'https://nodejs.org' },
    { name: 'Python Docs', url: 'https://docs.python.org' },
    { name: 'Go Docs', url: 'https://go.dev/doc' },
    { name: 'Rust Docs', url: 'https://doc.rust-lang.org' },
    { name: 'Astro', url: 'https://astro.build' },
    { name: 'Svelte', url: 'https://svelte.dev' },
    { name: 'Vue', url: 'https://vuejs.org' },
    { name: 'Angular', url: 'https://angular.dev' },
    { name: 'MongoDB', url: 'https://www.mongodb.com' },
    { name: 'Redis', url: 'https://redis.io' },
    { name: 'PlanetScale', url: 'https://planetscale.com' },
    { name: 'Turso', url: 'https://turso.tech' },
    { name: 'Clerk', url: 'https://clerk.com' },
    { name: 'Auth0', url: 'https://auth0.com' },
    { name: 'Stripe', url: 'https://stripe.com' },
    { name: 'Resend', url: 'https://resend.com' },
    { name: 'Sentry', url: 'https://sentry.io' },
    { name: 'PostHog', url: 'https://posthog.com' },
    { name: 'Linear', url: 'https://linear.app' },
    { name: 'Jira', url: 'https://www.atlassian.com/software/jira' },
    { name: 'Bitbucket', url: 'https://bitbucket.org' },
    { name: 'Replit', url: 'https://replit.com' },
    { name: 'Glitch', url: 'https://glitch.com' },
    { name: 'DevDocs', url: 'https://devdocs.io' },
    { name: 'Can I Use', url: 'https://caniuse.com' },
    { name: 'Regex101', url: 'https://regex101.com' },
    { name: 'JSON Crack', url: 'https://jsoncrack.com' },
    { name: 'Excalidraw', url: 'https://excalidraw.com' },
    { name: 'Hoppscotch', url: 'https://hoppscotch.io' },
    { name: 'Insomnia', url: 'https://insomnia.rest' },
  ]),

  'cat-ai': dedupeApps([
    { name: 'ChatGPT', url: 'https://chatgpt.com' },
    { name: 'Claude', url: 'https://claude.ai' },
    { name: 'Gemini', url: 'https://gemini.google.com' },
    { name: 'Perplexity', url: 'https://www.perplexity.ai' },
    { name: 'Hugging Face', url: 'https://huggingface.co' },
    { name: 'v0', url: 'https://v0.dev' },
    { name: 'DeepSeek', url: 'https://chat.deepseek.com' },
    { name: 'Grok', url: 'https://grok.com' },
    { name: 'NotebookLM', url: 'https://notebooklm.google.com' },
    { name: 'Cursor', url: 'https://www.cursor.com' },
    { name: 'Midjourney', url: 'https://www.midjourney.com' },
    { name: 'Runway', url: 'https://runwayml.com' },
    { name: 'ElevenLabs', url: 'https://elevenlabs.io' },
    { name: 'Suno', url: 'https://suno.com' },
    { name: 'Groq', url: 'https://groq.com' },
    { name: 'OpenRouter', url: 'https://openrouter.ai' },
    { name: 'Replicate', url: 'https://replicate.com' },
    { name: 'Poe', url: 'https://poe.com' },
    { name: 'Mistral', url: 'https://chat.mistral.ai' },
    { name: 'Phind', url: 'https://www.phind.com' },
    { name: 'Anthropic Console', url: 'https://console.anthropic.com' },
    { name: 'OpenAI Platform', url: 'https://platform.openai.com' },
    { name: 'Google AI Studio', url: 'https://aistudio.google.com' },
    { name: 'Vercel AI SDK', url: 'https://sdk.vercel.ai' },
    { name: 'LangChain', url: 'https://www.langchain.com' },
    { name: 'LlamaIndex', url: 'https://www.llamaindex.ai' },
    { name: 'Cohere', url: 'https://cohere.com' },
    { name: 'Together AI', url: 'https://www.together.ai' },
    { name: 'Fireworks AI', url: 'https://fireworks.ai' },
    { name: 'Ollama', url: 'https://ollama.com' },
    { name: 'LM Studio', url: 'https://lmstudio.ai' },
    { name: 'Lovable', url: 'https://lovable.dev' },
    { name: 'Bolt.new', url: 'https://bolt.new' },
    { name: 'Windsurf', url: 'https://codeium.com/windsurf' },
    { name: 'v0', url: 'https://v0.dev' },
    { name: 'Pika', url: 'https://pika.art' },
    { name: 'Kling AI', url: 'https://klingai.com' },
    { name: 'Udio', url: 'https://www.udio.com' },
    { name: 'Ideogram', url: 'https://ideogram.ai' },
    { name: 'Flux', url: 'https://blackforestlabs.ai' },
    { name: 'Gamma', url: 'https://gamma.app' },
    { name: 'Napkin AI', url: 'https://www.napkin.ai' },
    { name: 'Granola', url: 'https://www.granola.ai' },
    { name: 'Character.ai', url: 'https://character.ai' },
  ]),

  'cat-productivity': dedupeApps([
    { name: 'Gmail', url: 'https://mail.google.com' },
    { name: 'Notion', url: 'https://www.notion.so' },
    { name: 'Linear', url: 'https://linear.app' },
    { name: 'Calendar', url: 'https://calendar.google.com' },
    { name: 'Drive', url: 'https://drive.google.com' },
    { name: 'Slack', url: 'https://slack.com' },
    { name: 'Todoist', url: 'https://todoist.com' },
    { name: 'Trello', url: 'https://trello.com' },
    { name: 'Asana', url: 'https://asana.com' },
    { name: 'ClickUp', url: 'https://clickup.com' },
    { name: 'Obsidian', url: 'https://obsidian.md' },
    { name: 'Raycast', url: 'https://www.raycast.com' },
    { name: 'Loom', url: 'https://www.loom.com' },
    { name: 'Calendly', url: 'https://calendly.com' },
    { name: 'Zoom', url: 'https://zoom.us' },
    { name: 'Google Meet', url: 'https://meet.google.com' },
    { name: 'Miro', url: 'https://miro.com' },
    { name: 'Dropbox', url: 'https://www.dropbox.com' },
    { name: 'Google Docs', url: 'https://docs.google.com' },
    { name: 'Google Sheets', url: 'https://sheets.google.com' },
    { name: 'Google Slides', url: 'https://slides.google.com' },
    { name: 'Microsoft Teams', url: 'https://teams.microsoft.com' },
    { name: 'Outlook', url: 'https://outlook.live.com' },
    { name: 'Apple iCloud', url: 'https://www.icloud.com' },
    { name: 'Craft', url: 'https://www.craft.do' },
    { name: 'Coda', url: 'https://coda.io' },
    { name: 'Airtable', url: 'https://airtable.com' },
    { name: 'Monday.com', url: 'https://monday.com' },
    { name: 'Basecamp', url: 'https://basecamp.com' },
    { name: 'Things', url: 'https://culturedcode.com/things' },
    { name: 'TickTick', url: 'https://ticktick.com' },
    { name: 'Notion Calendar', url: 'https://www.notion.so/product/calendar' },
    { name: 'Fantastical', url: 'https://flexibits.com/fantastical' },
    { name: 'Arc', url: 'https://arc.net' },
    { name: 'Grammarly', url: 'https://www.grammarly.com' },
    { name: 'DeepL', url: 'https://www.deepl.com' },
    { name: '1Password', url: 'https://1password.com' },
    { name: 'Bitwarden', url: 'https://bitwarden.com' },
    { name: 'Raindrop.io', url: 'https://raindrop.io' },
    { name: 'Readwise', url: 'https://readwise.io' },
    { name: 'Pocket', url: 'https://getpocket.com' },
    { name: 'Excalidraw', url: 'https://excalidraw.com' },
  ]),

  'cat-design': dedupeApps([
    { name: 'Figma', url: 'https://www.figma.com' },
    { name: 'Dribbble', url: 'https://dribbble.com' },
    { name: 'Behance', url: 'https://www.behance.net' },
    { name: 'Awwwards', url: 'https://www.awwwards.com' },
    { name: 'Mobbin', url: 'https://mobbin.com' },
    { name: 'Framer', url: 'https://www.framer.com' },
    { name: 'Coolors', url: 'https://coolors.co' },
    { name: 'Unsplash', url: 'https://unsplash.com' },
    { name: 'Lucide Icons', url: 'https://lucide.dev' },
    { name: 'Fontshare', url: 'https://www.fontshare.com' },
    { name: 'Read.cv', url: 'https://read.cv' },
    { name: 'Layers', url: 'https://layers.to' },
    { name: 'Webflow', url: 'https://webflow.com' },
    { name: 'Spline', url: 'https://spline.design' },
    { name: 'Rive', url: 'https://rive.app' },
    { name: 'LottieFiles', url: 'https://lottiefiles.com' },
    { name: 'Canva', url: 'https://www.canva.com' },
    { name: 'Adobe CC', url: 'https://www.adobe.com/creativecloud.html' },
    { name: 'Sketch', url: 'https://www.sketch.com' },
    { name: 'Penpot', url: 'https://penpot.app' },
    { name: 'Pinterest', url: 'https://www.pinterest.com' },
    { name: 'Cosmos', url: 'https://www.cosmos.so' },
    { name: 'Are.na', url: 'https://www.are.na' },
    { name: 'Savee', url: 'https://savee.it' },
    { name: 'Godly', url: 'https://godly.website' },
    { name: 'Siteinspire', url: 'https://www.siteinspire.com' },
    { name: 'Land-book', url: 'https://land-book.com' },
    { name: 'Refero', url: 'https://refero.design' },
    { name: 'Screenlane', url: 'https://screenlane.com' },
    { name: 'Minimal Gallery', url: 'https://minimal.gallery' },
    { name: 'Google Fonts', url: 'https://fonts.google.com' },
    { name: 'Phosphor Icons', url: 'https://phosphoricons.com' },
    { name: 'Heroicons', url: 'https://heroicons.com' },
    { name: 'Radix UI', url: 'https://www.radix-ui.com' },
    { name: 'Tailwind UI', url: 'https://tailwindui.com' },
    { name: 'Aceternity UI', url: 'https://ui.aceternity.com' },
    { name: 'Magic UI', url: 'https://magicui.design' },
    { name: 'Pexels', url: 'https://www.pexels.com' },
    { name: 'Freepik', url: 'https://www.freepik.com' },
    { name: 'Squoosh', url: 'https://squoosh.app' },
  ]),

  'cat-daily': dedupeApps([
    { name: 'YouTube', url: 'https://www.youtube.com' },
    { name: 'Spotify', url: 'https://open.spotify.com' },
    { name: 'Reddit', url: 'https://www.reddit.com' },
    { name: 'X (Twitter)', url: 'https://x.com' },
    { name: 'Hacker News', url: 'https://news.ycombinator.com' },
    { name: 'Product Hunt', url: 'https://www.producthunt.com' },
    { name: 'Substack', url: 'https://substack.com' },
    { name: 'Medium', url: 'https://medium.com' },
    { name: 'Twitch', url: 'https://www.twitch.tv' },
    { name: 'Netflix', url: 'https://www.netflix.com' },
    { name: 'Instagram', url: 'https://www.instagram.com' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com' },
    { name: 'Threads', url: 'https://www.threads.net' },
    { name: 'Bluesky', url: 'https://bsky.app' },
    { name: 'Discord', url: 'https://discord.com/app' },
    { name: 'Telegram Web', url: 'https://web.telegram.org' },
    { name: 'WhatsApp Web', url: 'https://web.whatsapp.com' },
    { name: 'Apple Music', url: 'https://music.apple.com' },
    { name: 'SoundCloud', url: 'https://soundcloud.com' },
    { name: 'Prime Video', url: 'https://www.primevideo.com' },
    { name: 'Disney+', url: 'https://www.disneyplus.com' },
    { name: 'Letterboxd', url: 'https://letterboxd.com' },
    { name: 'Goodreads', url: 'https://www.goodreads.com' },
    { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
    { name: 'TechCrunch', url: 'https://techcrunch.com' },
    { name: 'The Verge', url: 'https://www.theverge.com' },
    { name: 'Wired', url: 'https://www.wired.com' },
    { name: 'Ars Technica', url: 'https://arstechnica.com' },
    { name: 'Morning Brew', url: 'https://www.morningbrew.com' },
    { name: 'TLDR', url: 'https://tldr.tech' },
    { name: 'Gumroad', url: 'https://gumroad.com' },
    { name: 'Kickstarter', url: 'https://www.kickstarter.com' },
    { name: 'Amazon', url: 'https://www.amazon.com' },
    { name: 'Flipkart', url: 'https://www.flipkart.com' },
  ]),

  'cat-jobs': dedupeApps([
    // Mainstream & Regional Job Boards
    { name: 'LinkedIn', url: 'https://www.linkedin.com/jobs' },
    { name: 'Naukri', url: 'https://www.naukri.com' },
    { name: 'Indeed', url: 'https://in.indeed.com' },
    { name: 'Wellfound', url: 'https://wellfound.com/jobs' },
    { name: 'Internshala', url: 'https://internshala.com' },
    { name: 'Glassdoor', url: 'https://www.glassdoor.co.in' },
    { name: 'Foundit', url: 'https://www.foundit.in' },
    { name: 'Shine', url: 'https://www.shine.com' },
    { name: 'Freshersworld', url: 'https://www.freshersworld.com' },
    { name: 'TimesJobs', url: 'https://www.timesjobs.com' },
    { name: 'Cutshort', url: 'https://cutshort.io' },
    { name: 'Instahyre', url: 'https://www.instahyre.com' },
    { name: 'Hirist', url: 'https://www.hirist.tech' },
    { name: 'WorkIndia', url: 'https://www.workindia.in' },
    { name: 'Apna', url: 'https://apna.co' },
    { name: 'AmbitionBox', url: 'https://www.ambitionbox.com' },
    // Tech, Startup & Remote Platforms
    { name: 'Y Combinator Jobs', url: 'https://www.workatastartup.com' },
    { name: 'Remote OK', url: 'https://remoteok.com' },
    { name: 'We Work Remotely', url: 'https://weworkremotely.com' },
    { name: 'Remotive', url: 'https://remotive.com' },
    { name: 'FlexJobs', url: 'https://www.flexjobs.com' },
    { name: 'Dice', url: 'https://www.dice.com' },
    { name: 'Levels.fyi', url: 'https://www.levels.fyi' },
    { name: 'Hired', url: 'https://hired.com' },
    { name: 'Arc.dev', url: 'https://arc.dev' },
    { name: 'Turing', url: 'https://www.turing.com' },
    { name: 'Toptal', url: 'https://www.toptal.com' },
    { name: 'Himalayas', url: 'https://himalayas.app' },
    { name: 'Welcome to the Jungle', url: 'https://www.welcometothejungle.com' },
    { name: 'Jobgether', url: 'https://jobgether.com' },
    // Internships, Freelance & Assessments
    { name: 'Unstop', url: 'https://unstop.com' },
    { name: 'Cuvette', url: 'https://cuvette.tech' },
    { name: 'Upwork', url: 'https://www.upwork.com' },
    { name: 'Fiverr', url: 'https://www.fiverr.com' },
    { name: 'Contra', url: 'https://contra.com' },
    { name: 'HackerEarth', url: 'https://www.hackerearth.com' },
    { name: 'CodeChef', url: 'https://www.codechef.com' },
    { name: 'Topcoder', url: 'https://www.topcoder.com' },
    // AI Training & Expert Networks
    { name: 'micro1', url: 'https://www.micro1.ai' },
    { name: 'Mercor', url: 'https://mercor.com' },
    { name: 'Handshake', url: 'https://joinhandshake.com' },
    { name: 'Outlier AI', url: 'https://outlier.ai' },
    { name: 'DataAnnotation', url: 'https://www.dataannotation.tech' },
    { name: 'Mindrift', url: 'https://mindrift.ai' },
    { name: 'Soul AI', url: 'https://www.soulhq.ai' },
    { name: 'TELUS Digital', url: 'https://www.telusdigital.com/careers' },
    { name: 'RWS TrainAI', url: 'https://www.rws.com/artificial-intelligence/train-ai-data-services/' },
    { name: 'Scale AI', url: 'https://scale.com/careers' },
    { name: 'Remotasks', url: 'https://www.remotasks.com' },
    { name: 'Alignerr', url: 'https://www.alignerr.com' },
    { name: 'Appen', url: 'https://appen.com' },
  ]),
};

/**
 * Looks up the curated app pack for a category.
 * Matches by built-in ID first, then by category name keyword,
 * and falls back to the full deduplicated catalog for custom categories.
 */
export function getCuratedPackForCategory(category: Category): CuratedApp[] {
  const lower = category.name.toLowerCase();

  // Quick Picks can pull directly from ANY category
  if (category.id === 'cat-quick-picks' || /(quick\s*pick|favorite|favourite|pinned)/.test(lower)) {
    return dedupeApps(Object.values(CURATED_CATALOG).flat());
  }

  if (CURATED_CATALOG[category.id]) {
    return CURATED_CATALOG[category.id];
  }

  if (/(job|career|hire|hiring|intern|remote|recruit|portal)/.test(lower)) {
    return CURATED_CATALOG['cat-jobs'];
  }
  if (/\b(ai|ml|llm|gpt|model|agent)/.test(lower)) {
    return CURATED_CATALOG['cat-ai'];
  }
  if (/(dev|code|eng|program|tech|build|tool)/.test(lower)) {
    return CURATED_CATALOG['cat-development'];
  }
  if (/(prod|work|task|note|office)/.test(lower)) {
    return CURATED_CATALOG['cat-productivity'];
  }
  if (/(design|ui|ux|inspo|inspir|creative|art)/.test(lower)) {
    return CURATED_CATALOG['cat-design'];
  }
  if (/(daily|media|social|news|entertain|stream|read)/.test(lower)) {
    return CURATED_CATALOG['cat-daily'];
  }

  return dedupeApps(Object.values(CURATED_CATALOG).flat());
}
