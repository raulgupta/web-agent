export interface SearchTermsInput {
  search_terms: string[];
}

export interface LinkData {
  index: number;
  text: string;
  url: string;
  selector_used: string;
  y_position?: number;
}

export interface SearchResult {
  status: 'pending' | 'success' | 'error';
  links: LinkData[];
  error: string | null;
}

export interface RunMetadata {
  run_id: string;
  timestamp: string;
  search_terms: string[];
  results: Record<string, SearchResult>;
}

export interface ScraperConfig {
  outputDir: string;
  useProxy: boolean;
  proxyAddress?: string;
  headless: boolean;
  disableImages: boolean;
}

export interface BrowserConfig {
  headless: boolean;
  defaultViewport: {
    width: number;
    height: number;
  };
  args: string[];
}