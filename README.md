# Admin Catalog Agent — nexagaze project

> Built by Founder Bilal

Automated catalog manager. Paste supplier URL → scrapes product data → AI generates SEO title/description → saves catalog.

## SEO Keywords
catalog manager, product scraper, SEO title generator, AliExpress scraper, supplier catalog tool, Ollama catalog AI, nexagaze, open source catalog, Founder Bilal

## Tech Stack
- Node.js / Express
- Axios + Cheerio (web scraping)
- Ollama AI (SEO content generation)
- JSON file-based catalog storage

## Setup
```bash
npm install
npm start
```

## Features
- Paste any supplier URL (AliExpress, etc.)
- Automatic product scraping (title, price, images)
- AI-generated SEO title and meta description
- AI-generated bullet points and category
- Save to local catalog with delete support
- View all saved products in table

## 📖 Documentation

### Architecture
Express.js server (port 3004). Three-step pipeline:
1. **Scrape** — axios + cheerio fetch product page → extract title, price, images, features
2. **Generate** — Ollama creates SEO-optimized title, description, bullet points
3. **Save** — Stores in `catalog.json` with unique ID and timestamp

### API Endpoints
```
POST /scrape   — { url: "aliexpress link" } → { product with SEO fields }
GET  /catalog  — Returns all saved products
POST /catalog  — { product: {...} } — Save product to catalog
DELETE /catalog/:id — Remove product
```

### Prompt
Ollama receives raw scraped data → outputs structured JSON with seo_title, seo_description (120-160 chars), bullet_points (4-6), and category.

## License
MIT — see [LICENSE](LICENSE)

---

**Contact:** ai@nexagaze.com | **WhatsApp:** 03103860653

---

## 🤝 Hire Me

Need a more advanced version? Want this built in Python, Rust, Go, or another language?  
I build custom AI agents, automation tools, and full-stack applications.

**Founder Bilal** — nexagaze  
📧 **Email:** ai@nexagaze.com  
📱 **WhatsApp:** 03103860653  
🌐 **GitHub:** [github.com/your-profile](https://github.com/your-profile)

> *"I don't just build projects — I build solutions that scale."*
