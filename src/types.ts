export interface Moment {
  id: number;
  title: string;
  content: string;
  date: string;
  image_url?: string;
  created_at: string;
}

export interface BucketItem {
  id: number;
  task: string;
  completed: boolean;
  created_at: string;
}

export interface Anniversary {
  id: number;
  title: string;
  date: string;
  reminder_days: number;
}

export interface Album {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

export interface Media {
  id: number;
  album_id: number;
  type: 'image' | 'video';
  url: string;
  description: string;
  created_at: string;
}
