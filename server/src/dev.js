/* `npm run dev`: igra i server zajedno na http://localhost:8080, bez Firebase-a. Podaci su u server/data/dev.json. */
'use strict';
const fs = require('fs'), path = require('path'); process.env.DEV_AUTH = '1'; if (!process.env.DATA_FILE) { const d = path.join(__dirname, '..', 'data'); fs.mkdirSync(d, { recursive: true }); process.env.DATA_FILE = path.join(d, 'dev.json'); }
require('./index');
