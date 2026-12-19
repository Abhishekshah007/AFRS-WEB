/**
 * Crawlers, link-preview fetchers, monitoring and scripted clients. They are welcome to
 * read the site, but they are not visitors: counting them inflated the visitor total and
 * wrote a database row (waking the Neon compute) for every crawler render.
 *
 * Deliberately broad: a false positive only means one person is not counted; it never
 * blocks them from using the site.
 */
const AUTOMATED_USER_AGENT =
  /bot\b|bot\/|crawl|spider|slurp|scrap|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|preview|facebookexternalhit|meta-external|whatsapp|telegram|skype|discord|slack|embedly|quora link|bingpreview|google-inspectiontool|google-read-aloud|feedfetcher|mediapartners|apis-google|gptbot|chatgpt|oai-searchbot|claude|anthropic|perplexity|bytespider|petalbot|yandex|baidu|ahrefs|semrush|mj12|dotbot|python|curl|wget|httpie|axios|node-fetch|undici|got\/|okhttp|go-http|java\/|libwww|httpclient|phantomjs|puppeteer|playwright|selenium|cypress/i

export function isAutomatedUserAgent(userAgent: string | null | undefined): boolean {
  const value = userAgent?.trim()
  if (!value) return true
  return AUTOMATED_USER_AGENT.test(value)
}
