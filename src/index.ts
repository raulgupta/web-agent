#!/usr/bin/env node

import { Command } from 'commander';
import * as fs from 'fs-extra';
import * as path from 'path';
import chalk from 'chalk';
import { WebScraper } from './WebScraper';
import { SearchTermsInput } from './types';

const program = new Command();

program
  .name('web-scraper')
  .description('TypeScript web scraper using Puppeteer with anti-detection features')
  .version('1.0.0')
  .argument('<json-file>', 'JSON file containing search terms')
  .option('-o, --output <dir>', 'Output directory', 'output')
  .option('--proxy <address>', 'Proxy to use (format: ip:port or user:pass@ip:port)')
  .option('--headless', 'Run in headless mode')
  .option('--images', 'Enable images (slower but more human-like)')
  .action(async (jsonFile: string, options) => {
    try {
      console.log(chalk.bold.blue('\n🌐 Web Scraper - TypeScript Edition\n'));

      if (!await fs.pathExists(jsonFile)) {
        console.error(chalk.red(`❌ Error: JSON file '${jsonFile}' not found`));
        process.exit(1);
      }

      const inputData: SearchTermsInput = await fs.readJson(jsonFile);

      if (!inputData.search_terms || !Array.isArray(inputData.search_terms)) {
        console.error(chalk.red('❌ Error: JSON file must contain a "search_terms" array'));
        process.exit(1);
      }

      console.log(chalk.cyan(`📋 Loaded ${inputData.search_terms.length} search terms from ${jsonFile}`));

      const scraper = new WebScraper({
        outputDir: options.output,
        useProxy: !!options.proxy,
        proxyAddress: options.proxy,
        headless: options.headless || false,
        disableImages: !options.images
      });

      const metadata = await scraper.processSearchTerms(inputData.search_terms);

      console.log(chalk.bold.green('\n📊 Search Summary:'));
      console.log(chalk.white(`Run ID: ${metadata.run_id}`));
      console.log(chalk.white(`Output directory: ${path.join(options.output, metadata.run_id)}`));
      console.log(chalk.white(`Search terms processed: ${metadata.search_terms.length}`));

      const successCount = Object.values(metadata.results).filter(r => r.status === 'success').length;
      console.log(chalk.white(`Successful searches: ${successCount}/${metadata.search_terms.length}`));

      const linkCount = Object.values(metadata.results).reduce((total, result) => {
        return total + (result.links?.length || 0);
      }, 0);
      console.log(chalk.white(`Total links captured: ${linkCount}`));

      console.log(chalk.gray('\nDetailed results saved in metadata.json'));
      console.log(chalk.bold.green('\n✨ Scraping completed successfully!\n'));

    } catch (error) {
      console.error(chalk.red(`\n❌ Fatal error: ${error}`));
      process.exit(1);
    }
  });

program.parse();

process.on('unhandledRejection', (reason, promise) => {
  console.error(chalk.red('Unhandled Rejection at:', promise, 'reason:', reason));
  process.exit(1);
});