# Shelf

A free, open-source, local-first **Bookmark Manager & Browser Startpage** built with React 19, TypeScript, Vite, and Tailwind CSS v4.

Zero signup, zero backend, zero tracking. Everything lives in your browser's `localStorage` with one-click JSON backup and restore.

---

## Features

- **Tactile App-Icon Tiles:** Large `80px × 80px` squircle tiles with automatic high-resolution favicons (via Google S2 Favicon service) and clean typographic monogram fallbacks.
- **Zero-Clutter Layout:** Only the icon and site name are shown on each tile. Edit and delete controls appear smoothly on hover or via right-click context menu.
- **Instant Search & Keyboard Navigation:** Press `/` or `⌘K` / `Ctrl+K` to focus search, filter across all categories in real time, and press `Enter` to open the top match in a new tab. Press `Esc` to clear or close modals.
- **Drag-and-Drop Reordering:** Reorder tiles within a category or drag them across categories with `@dnd-kit`. Positions persist automatically.
- **Categories & Bulk Launch:** Filter by category pills, rename or delete categories, and open every link in a category with `Open All ↗`.
- **Undo Toast:** Accidentally deleted a link or category? Restore it within 5 seconds via the bottom undo toast.
- **Light & Dark Themes:** Warm neutral light mode and true charcoal dark mode with zero gradients.
- **Local-First Persistence:** Stored in `localStorage` with one-click JSON export (`bookmarks-backup.json`) and import to transfer across devices.
- **Ready Out of the Box:** First-time visitors start with a tasteful starter set of 4 categories (Productivity, Development, Design & Inspiration, Daily & Media) and a dismissible privacy notice with a `Reset to Empty` option.

---

## Local Setup

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

Type check:

```bash
npm run typecheck
```

---

## Deploy

Shelf is a purely static frontend with no backend or environment variables required.

- **Vercel:** Import the repository — Vite is detected automatically (`npm run build`, output `dist`).
- **Netlify:** Connect the repository with build command `npm run build` and publish directory `dist`.

---

## Project Structure

```text
src/
├── components/
│   ├── BookmarkModal.tsx
│   ├── BookmarkTile.tsx
│   ├── CategoryModal.tsx
│   ├── CategoryPills.tsx
│   ├── CategorySection.tsx
│   ├── FaviconIcon.tsx
│   ├── Header.tsx
│   └── UndoToast.tsx
├── data/
│   └── defaultBookmarks.ts
├── hooks/
│   ├── useBookmarks.ts
│   └── useTheme.ts
├── types/
│   └── bookmark.ts
├── utils/
│   └── favicon.ts
├── App.tsx
├── index.css
└── main.tsx
```

---

## License

Released under the [MIT License](./LICENSE).
