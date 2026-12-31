#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
bin="$HOME/.local/bin"

mkdir -p "$bin"
install -m 755 "$root/emberc" "$bin/emberc"
install -m 755 "$root/forge" "$bin/forge"

PATH_LINE='export PATH="$HOME/.local/bin:$PATH"'
[ -f "$HOME/.profile" ] || touch "$HOME/.profile"
for rc in "$HOME/.profile" "$HOME/.bashrc" "$HOME/.zshrc"; do
    [ -f "$rc" ] || continue
    grep -qxF "$PATH_LINE" "$rc" || printf '\n%s\n' "$PATH_LINE" >> "$rc"
done

echo "Installed emberc and forge to $bin. Open a new terminal to refresh PATH."
