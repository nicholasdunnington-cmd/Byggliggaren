#!/usr/bin/env bash
set -euo pipefail

# Run from mobile/, after the workflow selects this app's icon-only.png.
# Capacitor generates legacy and adaptive launchers from different inputs.
color=${1:?Pass the Android icon background as a hex color}
[[ "$color" =~ ^#[[:xdigit:]]{6}$ ]] || { printf 'Invalid icon background color\n' >&2; exit 1; }
cp assets/icon-only.png assets/icon-foreground.png
printf '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><rect width="1024" height="1024" fill="%s"/></svg>\n' "$color" > assets/icon-background.svg
