export interface Category {
  id: string;
  name: string;
  position: number;
}

export interface Section {
  id: string;
  categoryId: string;
  name: string;
  position: number;
}

export interface Snippet {
  id: string;
  categoryId: string;
  /** null = directly under the category, not inside a section */
  sectionId: string | null;
  /** null = untitled */
  title: string | null;
  /** verbatim text — never trimmed or normalized */
  body: string;
  isMarkdown: boolean;
  position: number;
}

/** Shape of the JSON export/restore file. */
export interface ExportBundle {
  format: 'prompt-vault';
  version: 1;
  exportedAt: string;
  categories: Category[];
  sections: Section[];
  snippets: Snippet[];
}
