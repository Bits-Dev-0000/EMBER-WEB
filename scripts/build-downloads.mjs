import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOWNLOADS, RELEASE_VERSION } from '../lib/downloads.js';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bitRoot = resolve(siteRoot, '..');
const buildRoot = join(siteRoot, 'build', 'downloads');
const outDir = join(siteRoot, 'public', 'downloads');

const WIN_EMB = process.env.WIN_EMBERC || join(bitRoot, 'EMBER', 'target', 'release', 'emberc.exe');
const WIN_FORGE = process.env.WIN_FORGE || join(bitRoot, 'FORGE', 'target', 'release', 'forge.exe');
const LINUX_EMB = process.env.LINUX_EMBERC || join(siteRoot, 'build', 'linux', 'release', 'emberc');
const LINUX_FORGE = process.env.LINUX_FORGE || join(siteRoot, 'build', 'forge-linux', 'release', 'forge');

const README = (platform, installLine) => `Ember and Forge ${RELEASE_VERSION} (${platform})
Copyright Apache-2.0

Contents:
  emberc${platform === 'Windows x64' ? '.exe' : ''}   Ember compiler
  forge${platform === 'Windows x64' ? '.exe' : ''}    Forge CLI
  install.${platform === 'Windows x64' ? 'ps1' : 'sh'}  Copies both binaries to your user bin directory and adds it to PATH

Install:
  ${installLine}

Then open a new terminal and run:
  emberc --version
  forge --version

Rust 1.85+ (rustc) is required at runtime by emberc.
Cargo is not needed to use these binaries.

Uninstall:
  Remove the two binaries from the bin directory shown by the installer,
  then remove that directory from PATH.
`;

async function hashFile(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

async function main() {
  const winStage = join(buildRoot, 'windows');
  const linuxStage = join(buildRoot, 'linux');

  await rm(buildRoot, { recursive: true, force: true });
  await mkdir(winStage, { recursive: true });
  await mkdir(linuxStage, { recursive: true });
  await mkdir(outDir, { recursive: true });

  await cp(WIN_EMB, join(winStage, 'emberc.exe'));
  await cp(WIN_FORGE, join(winStage, 'forge.exe'));
  await cp(join(siteRoot, 'scripts', 'install.ps1'), join(winStage, 'install.ps1'));
  await writeFile(
    join(winStage, 'README.txt'),
    README('Windows x64', 'Unzip, then run .\\install.ps1 in PowerShell (or powershell -ExecutionPolicy Bypass -File .\\install.ps1)'),
  );

  await cp(LINUX_EMB, join(linuxStage, 'emberc'));
  await cp(LINUX_FORGE, join(linuxStage, 'forge'));
  await cp(join(siteRoot, 'scripts', 'install.sh'), join(linuxStage, 'install.sh'));
  await writeFile(
    join(linuxStage, 'README.txt'),
    README('Linux x64', 'Extract, then run ./install.sh (or sh ./install.sh)'),
  );

  execFileSync('tar.exe', ['-a', '-c', '-f', join(outDir, DOWNLOADS.windows.archive), 'emberc.exe', 'forge.exe', 'install.ps1', 'README.txt'], {
    cwd: winStage,
    stdio: 'inherit',
  });

  execFileSync(
    'docker',
    [
      'run', '--rm',
      '-v', `${linuxStage}:/stage:ro`,
      '-v', `${outDir}:/out`,
      'alpine:3.20',
      'sh', '-c',
      `mkdir -p /pkg && cp /stage/emberc /stage/forge /stage/install.sh /stage/README.txt /pkg/ && chmod 755 /pkg/emberc /pkg/forge /pkg/install.sh && tar -czf /out/${DOWNLOADS.linux.archive} -C /pkg emberc forge install.sh README.txt`,
    ],
    { stdio: 'inherit' },
  );

  const sums = [];
  for (const file of [DOWNLOADS.windows.archive, DOWNLOADS.linux.archive]) {
    sums.push(`${await hashFile(join(outDir, file))}  ${file}`);
  }
  await writeFile(join(outDir, 'SHA256SUMS'), `${sums.join('\n')}\n`);

  console.log(`Wrote ${DOWNLOADS.windows.archive}, ${DOWNLOADS.linux.archive}, SHA256SUMS to public/downloads/`);
}

await main();
