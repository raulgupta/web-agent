import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { Browser, Page } from 'puppeteer';
import * as fs from 'fs-extra';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import chalk from 'chalk';
import {
  LinkData,
  RunMetadata,
  ScraperConfig
} from './types';

puppeteer.use(StealthPlugin());

export class WebScraper {
  private config: ScraperConfig;
  private runId: string;
  private runDir: string;
  private metadata: RunMetadata;

  constructor(config: Partial<ScraperConfig> = {}) {
    this.config = {
      outputDir: config.outputDir || 'output',
      useProxy: config.useProxy || false,
      proxyAddress: config.proxyAddress,
      headless: config.headless || false,
      disableImages: config.disableImages ?? true
    };

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const randomStr = uuidv4().substring(0, 5);
    this.runId = `run_${timestamp}_${randomStr}`;

    this.runDir = path.join(this.config.outputDir, this.runId);
    fs.ensureDirSync(this.runDir);

    this.metadata = {
      run_id: this.runId,
      timestamp: new Date().toISOString(),
      search_terms: [],
      results: {}
    };

    console.log(chalk.blue(`🏭 Initialized Web Scraper with run ID: ${this.runId}`));
    console.log(chalk.blue(`📁 Output directory: ${this.runDir}`));
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .substring(0, 50) || 'unnamed';
  }

  private async humanLikeDelay(minMs: number = 500, maxMs: number = 2000): Promise<void> {
    const delay = Math.random() * (maxMs - minMs) + minMs;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  private async naturalType(page: Page, selector: string, text: string): Promise<void> {
    console.log(chalk.gray(`⌨️ Typing: '${text}'`));

    await page.click(selector, { clickCount: 3 });

    for (const char of text) {
      await page.type(selector, char);
      await this.humanLikeDelay(50, 150);

      if (Math.random() < 0.05) {
        await this.humanLikeDelay(300, 700);
      }
    }
  }

  private async setupBrowser(): Promise<Browser> {
    console.log(chalk.yellow('🔧 Setting up browser...'));

    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ];
    const userAgent = userAgents[Math.floor(Math.random() * userAgents.length)];

    const args = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process',
      `--user-agent=${userAgent}`,
      '--window-size=1920,1200',
      '--lang=en-US,en;q=0.9'
    ];

    if (this.config.disableImages) {
      args.push('--blink-settings=imagesEnabled=false');
    }

    if (this.config.useProxy && this.config.proxyAddress) {
      args.push(`--proxy-server=${this.config.proxyAddress}`);
      console.log(chalk.yellow(`🔒 Using proxy: ${this.config.proxyAddress}`));
    }

    const browser = await puppeteer.launch({
      headless: this.config.headless,
      defaultViewport: {
        width: 1920,
        height: 1200
      },
      args,
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    });

    console.log(chalk.green('✅ Browser launched successfully'));
    return browser;
  }

  private async applyStealthTechniques(page: Page): Promise<void> {
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined
      });

      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5]
      });

      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en']
      });

      Object.defineProperty(navigator, 'hardwareConcurrency', {
        get: () => 8
      });

      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters: any) => {
        if (parameters.name === 'notifications') {
          return Promise.resolve({ state: 'denied' } as PermissionStatus);
        }
        return originalQuery(parameters);
      };
    });
  }

  private async getLinksWithDualStrategy(page: Page): Promise<LinkData[]> {
    const allLinks: LinkData[] = [];

    try {
      const wideNetLinks = await page.evaluate(() => {
        const links: any[] = [];
        const elements = document.querySelectorAll('a[href^="http"]');

        elements.forEach((element) => {
          const anchor = element as HTMLAnchorElement;
          const text = anchor.textContent?.trim() || '';
          const href = anchor.href;
          const rect = anchor.getBoundingClientRect();

          if (
            text.length >= 10 &&
            rect.height > 0 &&
            !href.match(/privacy|terms|about|contact|feedback/i) &&
            !href.includes('duckduckgo.com/mac') &&
            !href.includes('duckduckgo.com/windows') &&
            !href.includes('duckduckgo.com/browser') &&
            !href.includes('duckduckgo.com/app') &&
            !href.includes('play.google.com') &&
            !href.includes('apps.apple.com') &&
            !href.includes('youtube.com') &&
            !href.includes('youtu.be')
          ) {
            links.push({
              text: text.substring(0, 100),
              url: href,
              y_position: rect.top,
              selector_used: 'a[href^="http"]'
            });
          }
        });

        return links.sort((a, b) => a.y_position - b.y_position).slice(0, 10);
      });

      wideNetLinks.forEach((link, index) => {
        allLinks.push({
          index,
          text: link.text,
          url: link.url,
          selector_used: link.selector_used,
          y_position: link.y_position
        });
      });

      console.log(chalk.green(`Found ${wideNetLinks.length} links with wide net selector`));
    } catch (error) {
      console.log(chalk.yellow('⚠️ Error with wide net selector:', error));
    }

    try {
      const newsLinks = await page.evaluate(() => {
        const links: any[] = [];
        const elements = document.querySelectorAll('article h2 a');

        elements.forEach((element) => {
          const anchor = element as HTMLAnchorElement;
          const text = anchor.textContent?.trim() || '';
          const href = anchor.href;
          const rect = anchor.getBoundingClientRect();

          if (
            text &&
            href &&
            rect.height > 0 &&
            !href.includes('play.google.com') &&
            !href.includes('apps.apple.com') &&
            !href.includes('youtube.com') &&
            !href.includes('youtu.be')
          ) {
            links.push({
              text: text.substring(0, 100),
              url: href,
              y_position: rect.top,
              selector_used: 'article h2 a'
            });
          }
        });

        return links.sort((a, b) => a.y_position - b.y_position).slice(0, 10);
      });

      newsLinks.forEach((link) => {
        if (!allLinks.some(l => l.url === link.url)) {
          allLinks.push({
            index: allLinks.length,
            text: link.text,
            url: link.url,
            selector_used: link.selector_used,
            y_position: link.y_position
          });
        }
      });

      console.log(chalk.green(`Found ${newsLinks.length} links with news headline selector`));
    } catch (error) {
      console.log(chalk.yellow('⚠️ Error with news headline selector:', error));
    }

    if (allLinks.length < 20) {
      try {
        const testIdLinks = await page.evaluate(() => {
          const links: any[] = [];
          const elements = document.querySelectorAll('a[data-testid="result-title-a"]');

          elements.forEach((element) => {
            const anchor = element as HTMLAnchorElement;
            const text = anchor.textContent?.trim() || '';
            const href = anchor.href;
            const rect = anchor.getBoundingClientRect();

            if (
              text &&
              href &&
              rect.height > 0 &&
              !href.includes('play.google.com') &&
              !href.includes('apps.apple.com') &&
              !href.includes('youtube.com') &&
              !href.includes('youtu.be')
            ) {
              links.push({
                text: text.substring(0, 100),
                url: href,
                y_position: rect.top,
                selector_used: 'a[data-testid="result-title-a"]'
              });
            }
          });

          return links.sort((a, b) => a.y_position - b.y_position);
        });

        testIdLinks.forEach((link) => {
          if (!allLinks.some(l => l.url === link.url) && allLinks.length < 20) {
            allLinks.push({
              index: allLinks.length,
              text: link.text,
              url: link.url,
              selector_used: link.selector_used,
              y_position: link.y_position
            });
          }
        });

        console.log(chalk.green(`Found ${testIdLinks.length} links with data-testid selector`));
      } catch (error) {
        console.log(chalk.yellow('⚠️ Error with data-testid selector:', error));
      }
    }

    return allLinks.slice(0, 20);
  }

  private async captureFullPage(page: Page, outputDir: string): Promise<string[]> {
    const screenshots: string[] = [];

    const totalHeight = await page.evaluate(() => document.body.scrollHeight);
    const viewportHeight = await page.evaluate(() => window.innerHeight);

    const numScreenshots = Math.max(1, Math.min(5, Math.floor(totalHeight / (viewportHeight * 0.7))));

    for (let i = 0; i < numScreenshots; i++) {
      const position = Math.floor(i * totalHeight / numScreenshots);
      console.log(chalk.gray(`📜 Scrolling to position ${position}px...`));

      await page.evaluate((pos) => window.scrollTo(0, pos), position);
      await this.humanLikeDelay(500, 1000);

      const screenshotPath = path.join(outputDir, `scroll_${i + 1}.png`);
      await page.screenshot({ path: screenshotPath });
      screenshots.push(screenshotPath);
    }

    return screenshots;
  }

  private async searchAndCapture(searchTerm: string, outputDir: string): Promise<LinkData[]> {
    const browser = await this.setupBrowser();
    const page = await browser.newPage();

    try {
      await this.applyStealthTechniques(page);

      console.log(chalk.cyan('🦆 Navigating to DuckDuckGo...'));
      await page.goto('https://duckduckgo.com/', { waitUntil: 'networkidle2' });

      const cookies = await page.cookies();
      await page.deleteCookie(...cookies);
      await this.humanLikeDelay();

      console.log(chalk.cyan('🔍 Looking for search input...'));
      await page.waitForSelector('input[name="q"]', { timeout: 5000 });

      await this.naturalType(page, 'input[name="q"]', searchTerm);

      console.log(chalk.cyan('🔘 Pressing Enter to search...'));
      await page.keyboard.press('Enter');

      await this.humanLikeDelay(2000, 4000);

      const searchResultsPath = path.join(outputDir, 'search_results.png');
      await page.screenshot({ path: searchResultsPath });
      console.log(chalk.green(`📸 Saved search results: ${searchResultsPath}`));

      const links = await this.getLinksWithDualStrategy(page);
      console.log(chalk.blue(`🔗 Found ${links.length} links using dual-selector strategy`));

      const linksJsonPath = path.join(outputDir, 'links.json');
      await fs.writeJson(linksJsonPath, links, { spaces: 2 });

      for (let i = 0; i < links.length; i++) {
        const link = links[i];
        const linkDir = path.join(outputDir, `link_${i + 1}_${this.sanitizeFilename(link.text)}`);
        await fs.ensureDir(linkDir);

        console.log(chalk.cyan(`🔗 Visiting link ${i + 1}/${links.length}: '${link.text.substring(0, 50)}...'`));

        try {
          await page.goto(link.url, { waitUntil: 'networkidle2', timeout: 30000 });
          await this.humanLikeDelay(2000, 3000);

          const initialViewPath = path.join(linkDir, 'initial_view.png');
          await page.screenshot({ path: initialViewPath });

          await this.captureFullPage(page, linkDir);
        } catch (error) {
          console.log(chalk.yellow(`⚠️ Error visiting link: ${error}`));
        }
      }

      return links;
    } catch (error) {
      console.log(chalk.red(`❌ Error during search: ${error}`));
      throw error;
    } finally {
      await browser.close();
      console.log(chalk.gray('🔌 Browser closed'));
    }
  }

  public async processSearchTerms(searchTerms: string[]): Promise<RunMetadata> {
    console.log(chalk.blue(`🔍 Processing ${searchTerms.length} search terms`));

    this.metadata.search_terms = searchTerms;

    for (let i = 0; i < searchTerms.length; i++) {
      const term = searchTerms[i];
      console.log(chalk.cyan(`\n🔎 Processing search term ${i + 1}/${searchTerms.length}: '${term}'`));

      const termDir = path.join(this.runDir, this.sanitizeFilename(term));
      await fs.ensureDir(termDir);

      this.metadata.results[term] = {
        status: 'pending',
        links: [],
        error: null
      };

      try {
        const linksData = await this.searchAndCapture(term, termDir);

        this.metadata.results[term] = {
          status: 'success',
          links: linksData,
          error: null
        };
      } catch (error) {
        console.log(chalk.red(`❌ Error processing search term '${term}': ${error}`));

        this.metadata.results[term] = {
          status: 'error',
          links: [],
          error: String(error)
        };
      }

      if (i < searchTerms.length - 1) {
        const delay = Math.random() * 3000 + 2000;
        console.log(chalk.gray(`⏱️ Waiting ${(delay / 1000).toFixed(1)} seconds before next search...`));
        await this.humanLikeDelay(delay, delay);
      }
    }

    await this.saveMetadata();
    return this.metadata;
  }

  private async saveMetadata(): Promise<void> {
    const metadataPath = path.join(this.runDir, 'metadata.json');
    await fs.writeJson(metadataPath, this.metadata, { spaces: 2 });
    console.log(chalk.green(`📝 Saved metadata to: ${metadataPath}`));
  }
}