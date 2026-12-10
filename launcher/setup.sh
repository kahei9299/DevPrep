#!/usr/bin/env bash
# Create DevPrep.app — a macOS application wrapper that launches DevPrep.
# Run once after cloning or updating. No admin privileges required.
#
# Usage: ./launcher/setup.sh [--install]
#   --install  Copy DevPrep.app to ~/Applications after creating it
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
APP_NAME="DevPrep"
APP_DIR="$SCRIPT_DIR/$APP_NAME.app"
INSTALL_FLAG="${1:-}"

echo "Creating $APP_NAME.app..."

# Clean previous build
rm -rf "$APP_DIR"

# Create macOS .app bundle structure
mkdir -p "$APP_DIR/Contents/MacOS"
mkdir -p "$APP_DIR/Contents/Resources"

# ── Info.plist ────────────────────────────────────────────────
cat > "$APP_DIR/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>devprep</string>
  <key>CFBundleIconFile</key>
  <string>icon</string>
  <key>CFBundleIdentifier</key>
  <string>com.devprep.launcher</string>
  <key>CFBundleName</key>
  <string>DevPrep</string>
  <key>CFBundleDisplayName</key>
  <string>DevPrep</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleVersion</key>
  <string>1.0</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0</string>
  <key>LSMinimumSystemVersion</key>
  <string>10.15</string>
  <key>NSHighResolutionCapable</key>
  <true/>
  <key>LSUIElement</key>
  <false/>
</dict>
</plist>
PLIST

# ── Executable (delegates to devprep.sh) ──────────────────────
cat > "$APP_DIR/Contents/MacOS/devprep" << LAUNCHER
#!/usr/bin/env bash
# Resolve repo from the .app bundle's installed location
REPO_DIR="$REPO_DIR"
exec "\$REPO_DIR/launcher/devprep.sh"
LAUNCHER
chmod +x "$APP_DIR/Contents/MacOS/devprep"

# ── Icon ──────────────────────────────────────────────────────
# Generate a simple icon using sips if no .icns exists
if [ -f "$SCRIPT_DIR/icon.icns" ]; then
  cp "$SCRIPT_DIR/icon.icns" "$APP_DIR/Contents/Resources/icon.icns"
elif command -v python3 >/dev/null 2>&1; then
  # Generate a minimal 256x256 PNG icon and convert to icns
  python3 -c "
import struct, zlib
def png_256():
    w, h = 256, 256
    bg = (9, 9, 9)       # #090909 dark background
    fg = (66, 200, 130)   # #42c882 green accent
    rows = []
    for y in range(h):
        row = b''
        for x in range(w):
            # Simple 'D' letterform
            cx, cy = x - 128, y - 128
            dist = (cx*cx + cy*cy) ** 0.5
            in_ring = 60 < dist < 90
            in_left = -20 < cx < -10 and -80 < cy < 80
            in_d = (in_ring and cx > -15) or in_left
            r, g, b = fg if in_d else bg
            row += struct.pack('BBB', r, g, b)
        rows.append(b'\x00' + row)
    raw = b''.join(rows)
    def chunk(ctype, data):
        c = ctype + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')
import sys; sys.stdout.buffer.write(png_256())
" > "$SCRIPT_DIR/_icon.png" 2>/dev/null

  if [ -f "$SCRIPT_DIR/_icon.png" ]; then
    # Convert PNG to icns via iconutil
    ICONSET="$SCRIPT_DIR/_icon.iconset"
    mkdir -p "$ICONSET"
    sips -z 256 256 "$SCRIPT_DIR/_icon.png" --out "$ICONSET/icon_256x256.png" >/dev/null 2>&1 || cp "$SCRIPT_DIR/_icon.png" "$ICONSET/icon_256x256.png"
    sips -z 128 128 "$SCRIPT_DIR/_icon.png" --out "$ICONSET/icon_128x128.png" >/dev/null 2>&1 || true
    iconutil -c icns "$ICONSET" -o "$APP_DIR/Contents/Resources/icon.icns" 2>/dev/null || true
    rm -rf "$ICONSET" "$SCRIPT_DIR/_icon.png"
  fi
fi

echo "Created: $APP_DIR"
chmod +x "$SCRIPT_DIR/devprep.sh" "$SCRIPT_DIR/devprep-stop.sh"

# ── Optional install ──────────────────────────────────────────
if [ "$INSTALL_FLAG" = "--install" ]; then
  INSTALL_DIR="$HOME/Applications"
  mkdir -p "$INSTALL_DIR"
  rm -rf "$INSTALL_DIR/$APP_NAME.app"
  cp -R "$APP_DIR" "$INSTALL_DIR/"
  echo "Installed: $INSTALL_DIR/$APP_NAME.app"
  echo "You can now launch DevPrep from Spotlight, Launchpad or the Dock."
else
  echo ""
  echo "To install to ~/Applications: ./launcher/setup.sh --install"
  echo "Or drag $APP_DIR to your desired location."
fi

echo ""
echo "Usage:"
echo "  Double-click DevPrep.app to start"
echo "  ./launcher/devprep-stop.sh to stop"
echo "  Logs: launcher/logs/"
