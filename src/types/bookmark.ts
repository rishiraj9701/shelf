export interface Bookmark {
  id: string;
  name: string;
  url: string;
  categoryId: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface BookmarkStore {
  version: number;
  categories: Category[];
  bookmarks: Bookmark[];
}

export type ThemeMode = 'light' | 'dark';

export interface UndoToastState {
  id: string;
  message: string;
  previousState: BookmarkStore;
}
