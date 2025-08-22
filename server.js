// server.js
const http = require('http');
const https = require('https');

// A function to fetch and parse the stories
function fetchTimeStories(callback) {
  https.get('https://time.com', (res) => {
    let htmlData = '';
    res.on('data', (chunk) => {
      htmlData += chunk;
    });

    res.on('end', () => {
      try {
        const stories = [];
        let searchPosition = 0;
        
        // This is the main HTML tag that identifies a story headline block
        const headlineMarker = '<h3 class="font-editorial text-mobile-h3 lg:text-h3">';

        while (stories.length < 6) {
          const headlineStart = htmlData.indexOf(headlineMarker, searchPosition);
          
          if (headlineStart === -1) {
            // No more stories found, stop looking
            break;
          }

          // Find the link within the story block
          const linkStart = htmlData.indexOf('href="', headlineStart) + 6; // 6 is the length of 'href="'
          const linkEnd = htmlData.indexOf('"', linkStart);
          const link = htmlData.substring(linkStart, linkEnd);

          // Find the title, which is usually in a span right after the link
          const titleStart = htmlData.indexOf('<span>', linkEnd) + 6; // 6 is the length of '<span>'
          const titleEnd = htmlData.indexOf('</span>', titleStart);
          const title = htmlData.substring(titleStart, titleEnd);

          // A simple check to make sure we've got a valid story
          if (link.startsWith('https://time.com') && title) {
            stories.push({ title: title.trim(), link });
          }

          // Move our search position past the headline we just processed
          searchPosition = headlineStart + headlineMarker.length;
        }

        callback(null, stories);

      } catch (err) {
        callback(err, null);
      }
    });

  }).on('error', (err) => {
    // Handle network errors
    console.log('Error fetching from time.com');
    callback(err, null);
  });
}

// Setting up the server
const server = http.createServer((req, res) => {
  if (req.url === '/getTimeStories' && req.method === 'GET') {
    fetchTimeStories((err, stories) => {
      if (err || stories.length === 0) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: "Failed to get stories." }));
        return;
      }
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(stories, null, 2));
    });
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Page Not Found');
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server started. Access it at: http://localhost:${PORT}/getTimeStories`);
});
