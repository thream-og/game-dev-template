// Dev server part of the frame: receives the player's notes and the play log and writes them into notizen/.
import fs from 'node:fs';
import path from 'node:path';

const MAX_BODY = 30 * 1024 * 1024;
const safe = text => String(text ?? '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 60) || 'unknown';

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) { reject(new Error('too large')); request.destroy(); return; }
      chunks.push(chunk);
    });
    request.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (error) { reject(error); } });
    request.on('error', reject);
  });
}

export function framePlugin() {
  return {
    name: 'frame-notes',
    configureServer(server) {
      // The gate sends its own test note somewhere else, so it never mixes with the player's notes.
      const root = process.env.FRAME_NOTES_DIR ?? path.join(server.config.root, 'notizen');
      const handle = (route, work) => server.middlewares.use(route, (request, response) => {
        if (request.method !== 'POST') { response.statusCode = 405; response.end(); return; }
        // Only the game's own page may write here: no other website open in the browser can drop files into the project.
        const origin = request.headers.origin;
        const foreign = origin && (() => { try { return new URL(origin).host !== request.headers.host; } catch { return true; } })();
        if (foreign || !String(request.headers['content-type'] ?? '').startsWith('application/json')) { response.statusCode = 403; response.end(); return; }
        readBody(request).then(body => { work(body); response.setHeader('content-type', 'application/json'); response.end('{"ok":true}'); })
          .catch(() => { response.statusCode = 400; response.end(); });
      });

      handle('/__frame/note', note => {
        const dir = path.join(root, 'offen');
        fs.mkdirSync(dir, { recursive: true });
        const name = `${safe(String(note.at).replace(/[:.]/g, '-').slice(0, 19))}-${safe(note.game)}`;
        const { image, ...rest } = note;
        if (typeof image === 'string' && image.startsWith('data:image/jpeg;base64,')) {
          fs.writeFileSync(path.join(dir, `${name}.jpg`), Buffer.from(image.slice(23), 'base64'));
          rest.picture = `${name}.jpg`;
        }
        fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(rest, null, 1));
      });

      handle('/__frame/log', body => {
        const dir = path.join(root, 'protokoll');
        fs.mkdirSync(dir, { recursive: true });
        const lines = (Array.isArray(body.entries) ? body.entries : []).map(entry => JSON.stringify(entry)).join('\n');
        if (lines) fs.appendFileSync(path.join(dir, `${safe(body.session)}-${safe(body.game)}.jsonl`), `${lines}\n`);
      });
    },
  };
}
