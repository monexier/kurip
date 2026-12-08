export type PageStatus = 'pending' | 'reading' | 'researching' | 'ready' | 'error';
export type ItemKind = 'idea' | 'task' | 'note';

export interface Page {
  id: string;
  source: 'scan' | 'quick';
  page_number: number | null;
  page_date: string;
  image_path: string | null;
  image_width: number | null;
  image_height: number | null;
  raw_text: string | null;
  title: string | null;
  status: PageStatus;
  error: string | null;
  created_at: string;
}

export interface Link {
  title: string;
  url: string;
}

export interface Item {
  id: string;
  page_id: string;
  position: number;
  kind: ItemKind;
  text: string;
  box_x: number | null;
  box_y: number | null;
  box_w: number | null;
  box_h: number | null;
  done: boolean;
  research_status: 'none' | 'pending' | 'ready' | 'error';
  research: string | null;
  links: Link[];
}
