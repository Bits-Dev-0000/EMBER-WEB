import { DOWNLOADS, RELEASE_VERSION } from './downloads';

export const SNIPPETS = {
  prereq: String.raw`rustc --version   # 1.85 or newer
cargo --version   # only needed to build from source
git --version     # optional, needed for forge registry sync`,
  download: {
    windows: [
      `Expand-Archive "$env:USERPROFILE\\Downloads\\${DOWNLOADS.windows.archive}" "$env:USERPROFILE\\Downloads\\ember-${RELEASE_VERSION}"`,
      `cd "$env:USERPROFILE\\Downloads\\ember-${RELEASE_VERSION}"`,
      String.raw`powershell -ExecutionPolicy Bypass -File .\install.ps1`,
    ].join('\n'),
    linux: [
      `mkdir -p ~/Downloads/ember-${RELEASE_VERSION}`,
      `tar -xzf ~/Downloads/${DOWNLOADS.linux.archive} -C ~/Downloads/ember-${RELEASE_VERSION}`,
      `cd ~/Downloads/ember-${RELEASE_VERSION}`,
      'sh ./install.sh',
    ].join('\n'),
  },
  verify: `emberc --version   # emberc ${RELEASE_VERSION}\nforge --version    # forge ${RELEASE_VERSION}`,
  quickStart: String.raw`$ forge new hello-ember
$ cd hello-ember
$ forge run
Hello from hello-ember!

$ emberc run src/main.emb
Hello from hello-ember!`,
  uninstall: {
    windows: String.raw`$bin = Join-Path $env:USERPROFILE '.ember\bin'

# Remove the two binaries, then the bin directory if it is empty
Remove-Item (Join-Path $bin 'emberc.exe') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $bin 'forge.exe') -Force -ErrorAction SilentlyContinue
if ((Test-Path $bin) -and -not (Get-ChildItem -Force $bin)) {
    Remove-Item $bin -Force
}

# Remove the bin directory from your user PATH
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if ($userPath) {
    $kept = $userPath -split ';' | Where-Object { $_ -and $_ -ne $bin }
    [Environment]::SetEnvironmentVariable('Path', ($kept -join ';'), 'User')
}

# Optional: delete Forge's global directory (config, cache, registry index)
# Remove-Item (Join-Path $env:USERPROFILE '.forge') -Recurse -Force

Write-Host 'Uninstalled emberc and forge. Open a new terminal to refresh PATH.'`,
    unix: String.raw`# Remove the two binaries (~/.local/bin itself is kept)
rm -f ~/.local/bin/emberc ~/.local/bin/forge

# Remove the PATH line added during installation from your shell startup files
PATH_LINE='export PATH="$HOME/.local/bin:$PATH"'
for rc in ~/.profile ~/.bashrc ~/.zshrc; do
    [ -f "$rc" ] || continue
    grep -qxF "$PATH_LINE" "$rc" || continue
    tmp=$(mktemp)
    grep -vxF "$PATH_LINE" "$rc" > "$tmp" || true
    mv "$tmp" "$rc"
done

# Optional: delete Forge's global directory (config, cache, registry index)
# rm -rf ~/.forge

echo 'Uninstalled emberc and forge. Open a new terminal to refresh PATH.'`,
  },
  source: {
    windows: String.raw`mkdir "$env:USERPROFILE\src"
cd "$env:USERPROFILE\src"
# Put the two repositories side by side:
#   git clone https://github.com/Bits-Dev-0000/EMBER
#   git clone https://github.com/Bits-Dev-0000/FORGE`,
    unix: String.raw`mkdir -p ~/src
cd ~/src
# Put the two repositories side by side:
#   git clone https://github.com/Bits-Dev-0000/EMBER
#   git clone https://github.com/Bits-Dev-0000/FORGE`,
  },
  build: {
    windows: String.raw`cd "$env:USERPROFILE\src"

# Ember compiler -> EMBER\target\release\emberc.exe
cargo build --release --manifest-path EMBER\Cargo.toml -p ember-compiler

# Forge CLI -> FORGE\target\release\forge.exe
cargo build --release --manifest-path FORGE\Cargo.toml`,
    unix: String.raw`cd ~/src

# Ember compiler -> EMBER/target/release/emberc
cargo build --release --manifest-path EMBER/Cargo.toml -p ember-compiler

# Forge CLI -> FORGE/target/release/forge
cargo build --release --manifest-path FORGE/Cargo.toml`,
  },
  sourcePath: {
    windows: String.raw`$bin = Join-Path $env:USERPROFILE '.ember\bin'
New-Item -ItemType Directory -Force -Path $bin | Out-Null

Copy-Item "$env:USERPROFILE\src\EMBER\target\release\emberc.exe" $bin -Force
Copy-Item "$env:USERPROFILE\src\FORGE\target\release\forge.exe" $bin -Force

$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (($userPath -split ';') -notcontains $bin) {
    $newPath = if ([string]::IsNullOrEmpty($userPath)) { $bin } else { "$userPath;$bin" }
    [Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
}

Write-Host "Installed emberc and forge to $bin. Open a new terminal to refresh PATH."`,
    unix: String.raw`mkdir -p ~/.local/bin
install -m 755 ~/src/EMBER/target/release/emberc ~/.local/bin/emberc
install -m 755 ~/src/FORGE/target/release/forge ~/.local/bin/forge

PATH_LINE='export PATH="$HOME/.local/bin:$PATH"'
touch ~/.profile
for rc in ~/.profile ~/.bashrc ~/.zshrc; do
    [ -f "$rc" ] || continue
    grep -qxF "$PATH_LINE" "$rc" || printf '\n%s\n' "$PATH_LINE" >> "$rc"
done
echo 'Installed emberc and forge. Open a new terminal to refresh PATH.'`,
  },
} as const;

export type SnippetKey =
  | 'prereq'
  | 'download.windows'
  | 'download.linux'
  | 'verify'
  | 'quickStart'
  | 'uninstall.windows'
  | 'uninstall.unix'
  | 'source.windows'
  | 'source.unix'
  | 'build.windows'
  | 'build.unix'
  | 'sourcePath.windows'
  | 'sourcePath.unix';

export interface SnippetBlock {
  code: string;
  language: string;
  html: string;
}

export type SnippetBlocks = Record<SnippetKey, SnippetBlock>;

export function rawSnippets(): Record<SnippetKey, { code: string; language: string }> {
  return {
    prereq: { code: SNIPPETS.prereq, language: 'bash' },
    'download.windows': { code: SNIPPETS.download.windows, language: 'powershell' },
    'download.linux': { code: SNIPPETS.download.linux, language: 'bash' },
    verify: { code: SNIPPETS.verify, language: 'bash' },
    quickStart: { code: SNIPPETS.quickStart, language: 'console' },
    'uninstall.windows': { code: SNIPPETS.uninstall.windows, language: 'powershell' },
    'uninstall.unix': { code: SNIPPETS.uninstall.unix, language: 'bash' },
    'source.windows': { code: SNIPPETS.source.windows, language: 'powershell' },
    'source.unix': { code: SNIPPETS.source.unix, language: 'bash' },
    'build.windows': { code: SNIPPETS.build.windows, language: 'powershell' },
    'build.unix': { code: SNIPPETS.build.unix, language: 'bash' },
    'sourcePath.windows': { code: SNIPPETS.sourcePath.windows, language: 'powershell' },
    'sourcePath.unix': { code: SNIPPETS.sourcePath.unix, language: 'bash' },
  };
}
