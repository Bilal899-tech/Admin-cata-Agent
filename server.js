import express from 'express';
import ollama from 'ollama';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CATALOG_FILE = join(__dirname, 'catalog.json');
const MODEL = 'minimax-m2.1:cloud';

const app = express();
app.use(express.json());
app.use(express.static('.'));

function loadCatalog() {
  if (!existsSync(CATALOG_FILE)) return [];
  try { return JSON.parse(readFileSync(CATALOG_FILE, 'utf-8')); } catch { return []; }
}

function saveCatalog(catalog) {
  writeFileSync(CATALOG_FILE, JSON.stringify(catalog, null, 2));
}

app.get('/catalog', (req, res) => {
  res.json(loadCatalog());
});

app.delete('/catalog/:id', (req, res) => {
  const catalog = loadCatalog();
  const filtered = catalog.filter(p => p.id !== req.params.id);
  if (filtered.length === catalog.length) return res.status(404).json({ error: 'Not found' });
  saveCatalog(filtered);
  res.json({ ok: true });
});

app.post('/scrape', async (req, res) => {
  const url = (req.body.url || '').trim();
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const { data: html } = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      timeout: 15000
    });

    const $ = cheerio.load(html);

    $('script, style, noscript, iframe, svg, nav, footer, header').remove();

    const title = $('h1').first().text().trim() || $('title').text().trim() || 'Unknown Product';
    const priceText = $('[class*="price"], [class*="Price"], [id*="price"], [id*="Price"]').first().text().trim();
    const images = [];
    $('img[src]').each((_, el) => {
      const src = $(el).attr('src');
      if (src && !src.includes('data:') && !src.includes('svg')) {
        const full = src.startsWith('http') ? src : new URL(src, url).href;
        if (!images.includes(full)) images.push(full);
      }
    });

    const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
    const textSnippet = bodyText.slice(0, 6000);

    const features = [];
    $('ul li, [class*="feature"], [class*="Feature"], [class*="bullet"]').each((_, el) => {
      const t = $(el).text().trim();
      if (t.length > 5 && t.length < 200) features.push(t);
    });

    const seoPrompt = `You are a professional e-commerce catalog manager. Given raw product data scraped from a supplier page, generate SEO-optimized content.

Raw Product Data:
- Title: ${title}
- Price: ${priceText || 'N/A'}
- Features found: ${features.slice(0, 10).join(' | ') || 'N/A'}
- Page text (first 6000 chars): ${textSnippet}

Return ONLY a JSON object with these fields:
- "seo_title": SEO-optimized product title (max 70 chars, keyword-rich, no fluff)
- "seo_description": Compelling meta description (120-160 chars, include key features, benefits, and a call to action)
- "bullet_points": Array of 4-6 key selling points as strings
- "category": Best-fit category for this product
- "price_estimate": The price if found, or "N/A"

Example:
{
  "seo_title": "Men's Waterproof Hiking Boots | Durable Leather Outdoor Shoes",
  "seo_description": "Tackle any trail with our waterproof leather hiking boots. Slip-resistant sole, cushioned insole, and reinforced toe for all-day comfort. Shop now!",
  "bullet_points": ["Waterproof leather upper keeps feet dry", "Slip-resistant rubber outsole for traction", "Cushioned memory foam insole for comfort", "Reinforced toe cap for durability", "Lightweight design reduces fatigue"],
  "category": "Shoes",
  "price_estimate": "$89.99"
}

Return ONLY valid JSON. No markdown. No explanation.`;

    const response = await ollama.chat({
      model: MODEL,
      messages: [{ role: 'user', content: seoPrompt }],
      options: { temperature: 0.2 }
    });

    const raw = response.message.content;
    const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    let seo = {};
    try { seo = JSON.parse(cleaned); } catch { seo = { error: 'Failed to parse AI response', raw: cleaned }; }

    const product = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      url,
      title,
      images: images.slice(0, 5),
      price: priceText || 'N/A',
      seo_title: seo.seo_title || '',
      seo_description: seo.seo_description || '',
      bullet_points: seo.bullet_points || [],
      category: seo.category || '',
      price_estimate: seo.price_estimate || priceText || 'N/A',
      created_at: new Date().toISOString()
    };

    res.json({ product, raw_seo: seo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/catalog', (req, res) => {
  const product = req.body.product;
  if (!product) return res.status(400).json({ error: 'Product required' });
  const catalog = loadCatalog();
  catalog.push(product);
  saveCatalog(catalog);
  res.json({ ok: true, count: catalog.length });
});

const PORT = 3004;
app.listen(PORT, () => {
  console.log(`\n[admin-cata-agent] http://localhost:${PORT}`);
  console.log(`nexagaze project — built by Founder Bilal`);
  console.log(`Contact: ai@nexagaze.com | WhatsApp: 03103860653\n`);
});
