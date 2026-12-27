import type { ReactElement } from 'react';
import { extractDomain } from '../utils/favicon';

/**
 * Crisp inline vector marks for core brands so they render infinitely sharp
 * on any DPI with zero blur, zero dark-mode invisibility, and native aspect ratios.
 */
function renderBrandSvg(domain: string): ReactElement | null {
  switch (domain) {
    // Gmail — crisp official 4-color M envelope
    case 'mail.google.com':
      return (
        <svg viewBox="0 0 256 193" className="w-[76%] h-auto max-h-[76%] block" aria-hidden="true">
          <path fill="#4285F4" d="M58.18 192.05V93.14L27.51 65.08 0 49.5V174.59c0 9.66 7.83 17.46 17.46 17.46h40.72z" />
          <path fill="#34A853" d="M197.82 192.05h40.73c9.66 0 17.45-7.8 17.45-17.46V49.5l-31.36 17.83-26.82 25.81v98.91z" />
          <path fill="#EA4335" d="M58.18 93.14l-4.17-38.65 4.17-36.99L128 69.87l69.82-52.37 4.67 34.99-4.67 40.65L128 145.5 58.18 93.14z" />
          <path fill="#FBBC04" d="M197.82 17.5V93.14L256 49.5V26.23c0-21.59-24.64-33.89-41.89-20.95L197.82 17.5z" />
          <path fill="#C5221F" d="M0 49.5l26.76 20.07L58.18 93.14V17.5L41.89 5.28C24.64-7.66 0 4.64 0 26.23V49.5z" />
        </svg>
      );

    // Google Calendar — crisp official 4-color tile with 31
    case 'calendar.google.com':
      return (
        <svg viewBox="0 0 192 192" className="w-[74%] h-[74%] block" aria-hidden="true">
          <rect x="40" y="40" width="112" height="112" fill="#FFFFFF" />
          <path fill="#4285F4" d="M152 40V14c0-7.73-6.27-14-14-14H14C6.27 0 0 6.27 0 14v124c0 7.73 6.27 14 14 14h26V40h112z" />
          <path fill="#1967D2" d="M152 152h26c7.73 0 14-6.27 14-14v-12h-40v26z" />
          <path fill="#EA4335" d="M152 152l40-40h-40v40z" />
          <path fill="#FBBC04" d="M192 40h-40v112h40V40z" />
          <path fill="#34A853" d="M152 152H40v40h112v-40z" />
          <path fill="#188038" d="M0 152v26c0 7.73 6.27 14 14 14h26v-40H0z" />
          <path fill="#1967D2" d="M192 40V14c0-7.73-6.27-14-14-14h-26v40h40z" />
          <text
            x="96"
            y="120"
            textAnchor="middle"
            fontFamily="Inter, Arial, sans-serif"
            fontWeight="700"
            fontSize="68"
            fill="#1A73E8"
          >
            31
          </text>
        </svg>
      );

    // Google Drive — crisp official multi-color triangle
    case 'drive.google.com':
      return (
        <svg viewBox="0 0 87.3 78" className="w-[76%] h-auto max-h-[76%] block" aria-hidden="true">
          <path fill="#0066DA" d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" />
          <path fill="#00AC47" d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z" />
          <path fill="#EA4335" d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.5l5.85 11.5z" />
          <path fill="#00832D" d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" />
          <path fill="#2684FC" d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" />
          <path fill="#FFBA00" d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" />
        </svg>
      );

    // Gemini — crisp luminous 4-point spark
    case 'gemini.google.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" aria-hidden="true">
          <defs>
            <linearGradient id="shelf-gemini-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4E82EE" />
              <stop offset="48%" stopColor="#9B72CB" />
              <stop offset="100%" stopColor="#D96570" />
            </linearGradient>
          </defs>
          <path
            fill="url(#shelf-gemini-grad)"
            d="M12 1C12 7.075 16.925 12 23 12C16.925 12 12 16.925 12 23C12 16.925 7.075 12 1 12C7.075 12 12 7.075 12 1Z"
          />
        </svg>
      );

    // Slack — crisp official 4-color hash mark
    case 'slack.com':
      return (
        <svg viewBox="0 0 127 127" className="w-[74%] h-[74%] block" aria-hidden="true">
          <path fill="#E01E5A" d="M27.2 80c0 7.3-5.9 13.2-13.2 13.2C6.7 93.2.8 87.3.8 80c0-7.3 5.9-13.2 13.2-13.2h13.2V80zm6.6 0c0-7.3 5.9-13.2 13.2-13.2 7.3 0 13.2 5.9 13.2 13.2v33c0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V80z" />
          <path fill="#36C5F0" d="M47 27c-7.3 0-13.2-5.9-13.2-13.2C33.8 6.5 39.7.6 47 .6c7.3 0 13.2 5.9 13.2 13.2V27H47zm0 6.7c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H13.9C6.6 60.1.7 54.2.7 46.9c0-7.3 5.9-13.2 13.2-13.2H47z" />
          <path fill="#2EB67D" d="M99.9 46.9c0-7.3 5.9-13.2 13.2-13.2 7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H99.9V46.9zm-6.6 0c0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V13.8C66.9 6.5 72.8.6 80.1.6c7.3 0 13.2 5.9 13.2 13.2v33.1z" />
          <path fill="#ECB22E" d="M80.1 99.8c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2-7.3 0-13.2-5.9-13.2-13.2V99.8h13.2zm0-6.6c-7.3 0-13.2-5.9-13.2-13.2 0-7.3 5.9-13.2 13.2-13.2h33.1c7.3 0 13.2 5.9 13.2 13.2 0 7.3-5.9 13.2-13.2 13.2H80.1z" />
        </svg>
      );

    // GitHub — crisp white Octocat (high contrast on dark background)
    case 'github.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" fill="#FFFFFF" aria-hidden="true">
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );

    // Vercel — crisp white triangle
    case 'vercel.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[70%] h-[70%] block" fill="#FFFFFF" aria-hidden="true">
          <path d="M12 2L24 22H0L12 2z" />
        </svg>
      );

    // YouTube — crisp wide red play pill (native aspect ratio, zero clipping)
    case 'youtube.com':
      return (
        <svg viewBox="0 0 28.57 20" className="w-[82%] h-auto block" aria-hidden="true">
          <path fill="#FF0000" d="M27.97 3.12A3.59 3.59 0 0 0 25.44.58C23.22 0 14.29 0 14.29 0S5.35 0 3.12.58A3.59 3.59 0 0 0 .59 3.12C0 5.36 0 10 0 10s0 4.64.59 6.88a3.59 3.59 0 0 0 2.53 2.54C5.35 20 14.29 20 14.29 20s8.93 0 11.15-.58a3.59 3.59 0 0 0 2.53-2.54C28.57 14.64 28.57 10 28.57 10s0-4.64-.6-6.88z" />
          <path fill="#FFFFFF" d="M11.43 14.29L18.86 10l-7.43-4.29v8.58z" />
        </svg>
      );

    // Spotify — crisp green circle + waves
    case 'open.spotify.com':
    case 'spotify.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" aria-hidden="true">
          <circle cx="12" cy="12" r="11.5" fill="#1DB954" />
          <path
            fill="none"
            stroke="#000000"
            strokeWidth="1.9"
            strokeLinecap="round"
            d="M6.8 9.2c3.7-1.1 7.8-.8 10.9.9M7.6 12.6c3-.9 6.3-.6 8.8.8M8.4 15.8c2.3-.7 4.9-.5 6.8.6"
          />
        </svg>
      );

    // Reddit — crisp orange circle + Snoo mark
    case 'reddit.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" aria-hidden="true">
          <circle cx="12" cy="12" r="11.5" fill="#FF4500" />
          <path fill="#FFFFFF" d="M19.2 12c0-.9-.7-1.6-1.6-1.6-.4 0-.8.2-1.1.4-1.1-.8-2.6-1.3-4.3-1.4l.7-3.4 2.4.5c0 .6.5 1.1 1.1 1.1s1.1-.5 1.1-1.1-.5-1.1-1.1-1.1c-.4 0-.8.3-1 .6l-2.7-.6c-.2 0-.4.1-.4.3l-.8 3.8c-1.7.1-3.2.6-4.3 1.4-.3-.3-.7-.4-1.1-.4-.9 0-1.6.7-1.6 1.6 0 .6.4 1.2.9 1.4 0 .2 0 .4 0 .6 0 2.5 2.9 4.5 6.5 4.5s6.5-2 6.5-4.5c0-.2 0-.4-.1-.6.6-.3 1-.8 1-1.4zM8.8 13.1c0-.6.5-1.1 1.1-1.1s1.1.5 1.1 1.1-.5 1.1-1.1 1.1-1.1-.5-1.1-1.1zm6 2.9c-.7.7-2.1.8-2.8.8s-2.1-.1-2.8-.8c-.2-.2-.2-.4 0-.6.2-.2.4-.2.6 0 .4.4 1.4.6 2.2.6s1.8-.2 2.2-.6c.2-.2.4-.2.6 0 .2.2.2.4 0 .6zm-.2-1.8c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1 1.1.5 1.1 1.1-.5 1.1-1.1 1.1z" />
        </svg>
      );

    // X (Twitter) — crisp white mark
    case 'x.com':
    case 'twitter.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[68%] h-[68%] block" fill="#FFFFFF" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );

    // LinkedIn — crisp blue in badge
    case 'linkedin.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" aria-hidden="true">
          <rect width="24" height="24" rx="4.5" fill="#0A66C2" />
          <path fill="#FFFFFF" d="M7.6 9.8H5.1V18h2.5V9.8zM6.35 5.6a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9zM18.9 13.3c0-2.5-1.3-3.7-3.1-3.7-1.4 0-2.1.8-2.4 1.3V9.8H11v8.2h2.5v-4.3c0-1.1.2-2.2 1.6-2.2s1.4 1.3 1.4 2.3V18h2.5v-4.7z" />
        </svg>
      );

    // Figma — crisp official 5-shape logo
    case 'figma.com':
      return (
        <svg viewBox="0 0 38 57" className="w-auto h-[74%] block" aria-hidden="true">
          <path fill="#1ABCFE" d="M19 28.5A9.5 9.5 0 1 1 28.5 19 9.5 9.5 0 0 1 19 28.5z" />
          <path fill="#0ACF83" d="M9.5 47.5A9.5 9.5 0 0 1 19 38v9.5a9.5 9.5 0 0 1-9.5 0z" />
          <path fill="#FF7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19z" />
          <path fill="#F24E1E" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" />
          <path fill="#A259FF" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" />
        </svg>
      );

    // Claude — crisp official warm terracotta starburst
    case 'claude.ai':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" aria-hidden="true">
          <g stroke="#D97757" strokeWidth="2.1" strokeLinecap="round">
            <line x1="12" y1="2.2" x2="12" y2="21.8" />
            <line x1="2.2" y1="12" x2="21.8" y2="12" />
            <line x1="5.07" y1="5.07" x2="18.93" y2="18.93" />
            <line x1="18.93" y1="5.07" x2="5.07" y2="18.93" />
            <line x1="3.1" y1="8.3" x2="20.9" y2="15.7" />
            <line x1="8.3" y1="3.1" x2="15.7" y2="20.9" />
            <line x1="15.7" y1="3.1" x2="8.3" y2="20.9" />
            <line x1="20.9" y1="8.3" x2="3.1" y2="15.7" />
          </g>
        </svg>
      );

    // Internshala — crisp official blue paper-plane / I badge
    case 'internshala.com':
      return (
        <svg viewBox="0 0 64 64" className="w-[74%] h-[74%] block" aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#008BDC" />
          <path
            fill="#FFFFFF"
            d="M46.5 18.2L15.8 30.8c-1.1.5-1 2.1.2 2.4l9.1 2.3 15.2-11.2c.4-.3.9.2.6.6L30.2 37.3l.3 8.1c0 1.2 1.5 1.7 2.2.8l4.7-5.5 5.4 3.4c.9.6 2.1.1 2.3-.9l3.1-23.3c.2-1.3-1-2.2-1.7-1.7z"
          />
        </svg>
      );

    // ChatGPT / OpenAI — crisp white minimal knot
    case 'chatgpt.com':
    case 'openai.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" fill="#FFFFFF" aria-hidden="true">
          <path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.06 6.06 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07zm-9.02 12.6a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.66zM2.34 7.9a4.48 4.48 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.9zm16.6 3.86L13.1 8.36l2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.4-.66zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66zM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08L8.7 5.46a.8.8 0 0 0-.39.68zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5z" />
        </svg>
      );

    // npm — crisp red square
    case 'npmjs.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[72%] h-[72%] block" aria-hidden="true">
          <rect width="24" height="24" rx="2.5" fill="#CB3837" />
          <path fill="#FFFFFF" d="M4.5 4.5h15v15h-3v-12H12v12H4.5z" />
        </svg>
      );

    // Linear — crisp white/silver circle
    case 'linear.app':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%] block" fill="#E4E4E7" aria-hidden="true">
          <path d="M2.89 13.87a9.7 9.7 0 0 0 7.24 7.24l-7.24-7.24zm-.4-2.16L12.29 21.5c.39-.04.77-.11 1.15-.21L2.71 10.56c-.1.38-.17.76-.22 1.15zm1.07-3.04l11.77 11.77c.41-.17.81-.37 1.19-.6L4.16 7.48c-.23.38-.43.78-.6 1.19zm1.98-2.42l12.21 12.21A9.72 9.72 0 1 0 5.54 6.25z" />
        </svg>
      );

    // Stack Overflow — crisp orange bars + gray tray
    case 'stackoverflow.com':
      return (
        <svg viewBox="0 0 24 24" className="w-[72%] h-[72%] block" aria-hidden="true">
          <path fill="#BCBBBB" d="M18.986 21.865v-6.404h2.134V24H1.844v-8.539h2.13v6.404z" />
          <path fill="#F48024" d="M6.114 19.73h10.742v-2.13H6.114v2.13zm.396-4.784l10.483 2.192.444-2.083-10.483-2.191-.444 2.082zm1.39-5.043l9.708 4.53.902-1.933-9.708-4.53-.902 1.933zm2.683-4.79l8.248 6.867 1.366-1.64-8.248-6.867-1.366 1.64zM15.893 0l-1.716 1.277 6.387 8.594 1.716-1.277L15.893 0z" />
        </svg>
      );

    // CodePen — crisp white wireframe cube
    case 'codepen.io':
      return (
        <svg viewBox="0 0 24 24" className="w-[72%] h-[72%] block" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2" />
          <line x1="12" y1="22" x2="12" y2="15.5" />
          <polyline points="22 8.5 12 15.5 2 8.5" />
          <polyline points="2 15.5 12 8.5 22 15.5" />
          <line x1="12" y1="2" x2="12" y2="8.5" />
        </svg>
      );

    // Perplexity — crisp white geometric asterisk
    case 'perplexity.ai':
      return (
        <svg viewBox="0 0 24 24" className="w-[72%] h-[72%] block" fill="none" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2v20M4.5 7.5h15v9h-15zM7 3l5 4.5L17 3M7 16.5V21l5-4.5 5 4.5v-4.5" />
        </svg>
      );

    // v0 — crisp white typographic mark
    case 'v0.dev':
      return (
        <svg viewBox="0 0 64 40" className="w-[78%] h-auto block" fill="#FFFFFF" aria-hidden="true">
          <path d="M4 8h8l8 18 8-18h8L24 34h-8L4 8z" />
          <path d="M40 8h16a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4zm4 7v12h8V15h-8z" />
        </svg>
      );

    // Notion — crisp white cube N
    case 'notion.so':
      return (
        <svg viewBox="0 0 24 24" className="w-[72%] h-[72%] block" aria-hidden="true">
          <path fill="#FFFFFF" d="M4.46 4.21c.73.59 1 .55 2.38.46l12.95-.78c.27 0 .05-.27-.05-.31l-2.16-1.56c-.41-.32-.96-.69-2.01-.6L3.09 2.33c-.46.05-.55.28-.37.46l1.74 1.42zm.78 3.02v13.6c0 .73.37 1.01 1.19.96l14.23-.82c.82-.05.91-.55.91-1.15V6.31c0-.59-.23-.91-.73-.87l-14.87.87c-.55.04-.73.32-.73.92zm14.04.73c.09.41 0 .82-.41.87l-.69.14v10.06c-.59.32-1.14.5-1.6.5-.73 0-.91-.23-1.46-.91l-4.48-7.04v6.81l1.42.32s0 .82-1.14.82l-3.15.18c-.09-.18 0-.64.32-.73l.82-.23V9.97l-1.14-.09c-.09-.41.14-1.01.78-1.05l3.38-.23 4.66 7.13V9.42l-1.19-.14c-.09-.5.27-.87.73-.91l3.15-.19z" />
        </svg>
      );

    // MDN Docs — crisp white M slash mark
    case 'developer.mozilla.org':
      return (
        <svg viewBox="0 0 64 48" className="w-[78%] h-auto block" fill="#FFFFFF" aria-hidden="true">
          <path d="M18 4L6 44h6L24 4h-6zm14 0L20 44h6L38 4h-6zm8 0v40h6V18l6 14 6-14v26h6V4h-6l-6 15-6-15h-6z" />
        </svg>
      );

    default:
      return null;
  }
}

export function getBrandIcon(url: string): ReactElement | null {
  const domain = extractDomain(url);
  if (!domain) return null;
  return renderBrandSvg(domain);
}
