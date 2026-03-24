export interface SubstackCookies {
  substackSid: string;
  substackLli: string;
}

export interface SubstackSubscription {
  id: number;
  publication: {
    id: number;
    name: string;
    subdomain: string;
    custom_domain?: string;
    logo_url?: string;
    author_name?: string;
    description?: string;
  };
}

export interface SubstackPost {
  id: number;
  title: string;
  slug: string;
  subtitle?: string;
  post_date: string;
  canonical_url: string;
  cover_image?: string;
  description?: string;
  truncated_body_text?: string;
  body_html?: string;
  publishedBylines: Array<{
    id: number;
    name: string;
    photo_url?: string;
  }>;
  publication?: {
    id: number;
    name: string;
    subdomain: string;
    logo_url?: string;
  };
  audience?: string;
  is_paywalled?: boolean;
}

export interface SubstackFeedResponse {
  posts: SubstackPost[];
  hasMore: boolean;
}

export interface TranslatedPost extends SubstackPost {
  title_ja?: string;
  subtitle_ja?: string;
  body_html_ja?: string;
  truncated_body_text_ja?: string;
}
