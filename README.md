# TypeScript Web Scraper

A TypeScript-based web scraper using Puppeteer with anti-detection features, designed to search and capture screenshots from DuckDuckGo.

## Features

- **Anti-detection**: Uses puppeteer-extra-plugin-stealth and custom techniques to avoid bot detection
- **Human-like behavior**: Natural typing, random delays, and realistic browsing patterns
- **Dual-selector strategy**: Multiple fallback methods for extracting links
- **Organized output**: Structured directory hierarchy for search results and screenshots
- **Headful/Headless modes**: Can run with or without browser UI
- **Proxy support**: Optional proxy configuration
- **Full page capture**: Scrolls and captures multiple screenshots per page

## Installation

```bash
# Install dependencies with yarn
yarn install

# Or with npm
npm install
```

## Usage

```bash
# Build the TypeScript project
yarn build

# Run the scraper
yarn start <json-file> [options]

# Or run directly with ts-node
yarn dev <json-file> [options]
```

### Options

- `-o, --output <dir>`: Output directory (default: `output`)
- `--proxy <address>`: Proxy server (format: `ip:port` or `user:pass@ip:port`)
- `--headless`: Run in headless mode (no browser UI)
- `--images`: Enable images (slower but more human-like, disabled by default)

### Input Format

Create a JSON file with search terms:

```json
{
  "search_terms": [
    "web scraping",
    "puppeteer automation",
    "typescript tutorial"
  ]
}
```

### Example Commands

```bash
# Run with default settings (headful mode)
yarn start search_terms.json

# Run in headless mode
yarn start search_terms.json --headless

# Run with custom output directory
yarn start search_terms.json --output my-results

# Run with proxy
yarn start search_terms.json --proxy http://proxy.example.com:8080
```

## Output Structure

```
output/
└── run_[timestamp]_[id]/
    ├── metadata.json              # Run metadata and results summary
    └── [search_term]/
        ├── search_results.png      # Screenshot of search results
        ├── links.json              # Extracted links data
        └── link_[n]_[title]/
            ├── initial_view.png    # Initial page view
            └── scroll_[n].png      # Scrolled page sections
```

## Scripts

- `yarn build`: Compile TypeScript to JavaScript
- `yarn start`: Run the compiled scraper
- `yarn dev`: Run with ts-node (development)
- `yarn clean`: Remove build and output directories

## Requirements

- Node.js 18+
- Google Chrome installed at `/Applications/Google Chrome.app` (macOS)
  - For other OS, update the `executablePath` in `src/WebScraper.ts`

## Architecture

- **WebScraper.ts**: Main scraper class with browser automation logic
- **types.ts**: TypeScript interfaces and type definitions
- **index.ts**: CLI entry point using Commander.js

## Features Implementation

1. **Stealth Techniques**: Overrides navigator properties, uses random user agents
2. **Natural Typing**: Variable typing speed with occasional pauses
3. **Smart Link Extraction**: Three-tier selector strategy for reliability
4. **Screenshot Management**: Organized directory structure with metadata
5. **Error Handling**: Graceful failure recovery per search term

## Notes

- The scraper is configured to use Google Chrome by default on macOS
- Adjust timeouts and delays in the code for different network speeds
- DuckDuckGo may occasionally show CAPTCHAs with heavy usage