/* ============================================================================
   SINGLE-COMMAND LAUNCHER (start.js)
   Runs both the Vite Frontend (port 5173) and the WebSocket Room Server (port 8080)
   ============================================================================ */
import { spawn } from 'child_process';

console.log('\n🌿 Starting THE CONVENIENCE TRAP...\n');

const roomServer = spawn('node', ['server.js'], { stdio: 'inherit', shell: true });
const viteFrontend = spawn('npx', ['vite', '--host'], { stdio: 'inherit', shell: true });

process.on('SIGINT', () => {
  roomServer.kill();
  viteFrontend.kill();
  process.exit();
});