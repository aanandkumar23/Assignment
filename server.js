const http = require('http');
const https = require('https');

// Function to grab some latest TIME stories
function getTimeStories(cb) {
  https.get('https://time.com', (res) => {
    let buffer = '';

    res.on('data', chunk => {
      buffer += chunk;
    });

    res.on('end', () => {
      try {
        const articles = [];
        let pos = 0;

        // This wrap each story headline.
        const storyTag = '<h3 class="font-editorial text-mobile-h3 lg:text-h3">';

        while (articles.length < 6) {
          const h3Start = buffer.indexOf(storyTag, pos);

          if (h3Start === -1) {
            break;
          }

          const hrefStart = buffer.indexOf('href="', h3Start) + 6;
          const hrefEnd = buffer.indexOf('"', hrefStart);
          const link = buffer.substring(hrefStart, hrefEnd);

          const textStart = buffer.indexOf('<span>', hrefEnd) + 6;
          const textEnd = buffer.indexOf('</span>', textStart);
          const headline = buffer.substring(textStart, textEnd);

          if (link.startsWith('https://time.com') && headline) {
            articles.push({
              title: headline.trim(),
              link: link
            });
          }

          pos = h3Start + storyTag.length;
        }

        cb(null, articles);

      } catch (e) {
        cb(e, null);
      }
    });

  }).on('error', (err) => {
    console.error('Couldn’t reach time.com:', err.message);
    cb(err, null);
  });
}

// Creating simple HTTP server
const server = http.createServer((req, res) => {
  if (req.url === '/getTimeStories' && req.method === 'GET') {
    getTimeStories((err, list) => {
      if (err || !list || list.length === 0) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Could not fetch stories right now.' }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(list, null, 2));
    });
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Oops, nothing here.');
  }
});

// start listening on port 3000
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server is running. Try: http://localhost:${PORT}/getTimeStories`);
});
