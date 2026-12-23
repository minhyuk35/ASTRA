export type HubAuthor = {
  id: string;
  nickname: string | null;
  handle: string | null;
  image?: string | null;
  bio?: string | null;
};
export type Listing = {
  id: string;
  authorId: string;
  kind: string;
  title: string;
  content: string;
  tags: string;
  budget: string;
  schedule: string;
  link: string;
  status: string;
  createdAt: string;
  featuredUntil: string | null;
  featured?: boolean;
  saved?: boolean;
  isOwner?: boolean;
  authenticated?: boolean;
  author: HubAuthor;
  _count: { replies?: number; saves: number };
  replies?: {
    id: string;
    content: string;
    createdAt: string;
    author: HubAuthor;
  }[];
};
