const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/scrape-instagram', async (req, res) => {
  const { url } = req.body;
  
  if (!url || !url.includes('instagram.com')) {
    return res.status(400).json({ error: 'Invalid Instagram URL' });
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    
    const data = await page.evaluate(() => {
      const getMeta = (prop) => {
        const el = document.querySelector(`meta[property="${prop}"]`);
        return el ? el.content : '-';
      };
      
      const usernameMatch = window.location.pathname.match(/\/p\/[^\/]+\/?$/) 
        ? document.querySelector('a[href^="/"]')?.getAttribute('href')?.replace(/\//g, '')
        : window.location.pathname.split('/')[1];

      return {
        caption: getMeta('og:description').substring(0, 500) || '-',
        likes: '-',
        comments: '-',
        uploadDate: '-',
        mediaType: document.querySelector('video') ? 'Video' : 'Image',
        username: usernameMatch || '-',
        profileName: getMeta('og:title')?.split('•')[0]?.trim() || '-',
        followers: '-',
        profileUrl: `https://instagram.com/${usernameMatch}`,
        status: '✅ Done'
      };
    });

    res.json(data);
    
  } catch (error) {
    res.status(500).json({ error: 'Scrape failed: ' + error.message });
  } finally {
    if (browser) await browser.close();
  }
});

app.get('/', (req, res) => res.json({ status: 'API running' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));