// Read config as TEXT, do not execute it. Reject non-public secrets and malformed config.
const fs=require('node:fs');const s=fs.readFileSync('cloud-config.js','utf8');
const m=s.match(/\burl\s*:\s*['"](https:\/\/[a-z0-9-]+\.supabase\.co)\/?['"]/),k=s.match(/\bkey\s*:\s*['"]([^'"]+)['"]/);
let valid=false;if(k){if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k[1]))valid=true;else try{valid=JSON.parse(Buffer.from(k[1].split('.')[1],'base64url')).role==='anon'}catch{}}
if(!m||!valid||/sb_secret_|service_role\s*[:=]/i.test(s.replace(/^\s*\/\/.*$/gm,''))){console.error('Invalid cloud-config.js: expected Project URL and public publishable/anon key.');process.exit(1)}
console.log('Public cloud config format OK (no values printed).');
