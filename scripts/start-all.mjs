import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const root = process.cwd();
const envFile = resolve(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    const value = match[2].replace(/^(?:"(.*)"|'(.*)')$/, (_, doubleQuoted, singleQuoted) => doubleQuoted ?? singleQuoted);
    process.env[match[1]] = value;
  }
}

const missingSettings = ['JWT_SECRET', 'SPRING_DATASOURCE_USERNAME', 'SPRING_DATASOURCE_PASSWORD']
  .filter((name) => !process.env[name]);
if (missingSettings.length > 0) {
  console.error(`Missing ${missingSettings.join(', ')}. Set them in the root .env file before starting.`);
  process.exit(1);
}

const backendDir = resolve(root, 'PayrollManagementSystem');
const pythonDir = resolve(root, 'python_service');
const children = [];
let stopping = false;

const services = [
  {
    name: 'Java backend',
    port: 8081,
    cwd: backendDir,
    command: '.\\mvnw.cmd spring-boot:run',
  },
  {
    name: 'Python face service',
    port: 5001,
    cwd: pythonDir,
    command: '.\\.venv\\Scripts\\python.exe app.py',
  },
];

for (const service of services) {
  if (!existsSync(service.cwd)) {
    console.error(`Cannot find ${service.name} folder: ${service.cwd}`);
    process.exit(1);
  }
}
if (!existsSync(resolve(backendDir, 'mvnw.cmd'))) {
  console.error('Cannot find PayrollManagementSystem\\mvnw.cmd.');
  process.exit(1);
}
if (!existsSync(resolve(pythonDir, '.venv', 'Scripts', 'python.exe'))) {
  console.error('Cannot find python_service\\.venv\\Scripts\\python.exe. Create/install the Python environment first.');
  process.exit(1);
}

function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.pid) {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    }
  }
  setTimeout(() => process.exit(code), 300);
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));

function start(job) {
  console.log(`\\n=== Starting ${job.name} ===`);
  const child = spawn('cmd.exe', ['/d', '/s', '/c', job.command], {
    cwd: job.cwd,
    stdio: 'inherit',
  });
  children.push(child);
  child.on('error', (error) => {
    console.error(`Could not start ${job.name}: ${error.message}`);
    stopAll(1);
  });
  child.on('exit', (code) => {
    if (!stopping && code !== 0) {
      console.error(`${job.name} stopped with exit code ${code}.`);
      stopAll(code ?? 1);
    }
  });
  return child;
}

function isPortReady(port) {
  return new Promise((resolveCheck) => {
    const socket = createConnection({ host: '127.0.0.1', port });
    let finished = false;
    const finish = (ready) => {
      if (finished) return;
      finished = true;
      socket.destroy();
      resolveCheck(ready);
    };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.setTimeout(1000, () => finish(false));
  });
}

async function waitUntilReady(service, timeoutMs = 120000) {
  const startTime = Date.now();
  while (!stopping && Date.now() - startTime < timeoutMs) {
    if (await isPortReady(service.port)) {
      console.log(`${service.name} is ready on port ${service.port}.`);
      return;
    }
    await delay(500);
  }
  throw new Error(`${service.name} did not become ready on port ${service.port} within two minutes.`);
}

try {
  const java = services[0];
  const python = services[1];
  start(java);
  start(python);
  console.log('Waiting for Java and Python services before opening the website...');
  await Promise.all([waitUntilReady(java), waitUntilReady(python)]);

  console.log('\\n=== Starting frontend (port 3000) and opening the browser ===');
  start({
    name: 'Frontend',
    cwd: root,
    command: 'npm run dev:frontend',
  });
  console.log('All services are starting. Keep this terminal open; press Ctrl+C to stop them.');
} catch (error) {
  console.error(error.message);
  stopAll(1);
}
