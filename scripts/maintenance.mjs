import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const filePath = path.resolve('maintenance.json');
const action = (process.argv[2] || 'status').toLowerCase();
const customMessage = process.argv.slice(3).join(' ').trim();

const current = JSON.parse(fs.readFileSync(filePath, 'utf8'));

if (action === 'status') {
  console.log('Current maintenance.json:', JSON.stringify(current, null, 2));
  process.exit(0);
}

if (action !== 'on' && action !== 'off') {
  console.error('Usage: node scripts/maintenance.mjs <on|off|status> [optional message]');
  process.exit(1);
}

const updated = {
  enabled: action === 'on',
  title: current.title || 'Scheduled Maintenance',
  message:
    customMessage ||
    current.message ||
    'SumNote is currently undergoing maintenance. Please check back shortly.',
};

fs.writeFileSync(filePath, JSON.stringify(updated, null, 2) + '\n', 'utf8');
console.log(`Maintenance mode set to: ${updated.enabled ? 'ON' : 'OFF'}`);

try {
  execSync('git add maintenance.json', { stdio: 'inherit' });
  execSync(`git commit -m "chore: turn maintenance mode ${action.toUpperCase()}"`, {
    stdio: 'inherit',
  });
  execSync('git push origin main', { stdio: 'inherit' });
  console.log('Pushed maintenance.json to GitHub. Phones will reflect this shortly.');
} catch (err) {
  console.error('Updated local maintenance.json, but git commit/push failed:', err.message);
  process.exit(1);
}
