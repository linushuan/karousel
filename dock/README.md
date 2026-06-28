# Karousel "Current Desktop" widget (dock)

A Plasma 6 panel widget that shows the current desktop's tiled windows as
app icons, **in karousel's column order** (columns left→right, windows stacked
top→bottom within a column). Hovering an icon shows the window caption.

## How it works (bridge-PULL architecture, event-driven)

`callDBus` does **not** work from karousel's packaged KWin script context on
Plasma 6.7.x (it crashed kwin_wayland on 6.7.0, is silently dropped on 6.7.1).
It **does** work from a script loaded on demand via `loadScript` — and (verified
on 6.7.1) such a script *persists* after `run()` with its signal connections
alive, and `callDBus` works from a signal handler. So the data flow is driven
entirely from outside karousel — karousel itself stays untouched:

```
  bridge --loadScript+run (ONCE)--> probe (resident in KWin)
                                       |
                                       | on a layout-changing signal, if the
                                       | order actually changed:
                                       | callDBus UpdateOrder(json)
                                       v
  bridge UpdateOrder --atomic write--> /tmp/karousel-order.json
                                       |
                                       | cat, interval 250ms
                                       v
                                    widget (Plasma applet)
```

- **`karousel-bridge.py`** — a daemon that (1) owns the session-bus name
  `org.karousel.Bridge` and on `UpdateOrder(s)` writes the JSON atomically to
  `/tmp/karousel-order.json`, and (2) injects `karousel-probe.js` into KWin
  **once** via `loadScript`+`run` (retrying until KWin answers at startup). A
  slow 3-minute watchdog re-injects the probe as cheap insurance against it being lost
  (e.g. KWin replaced mid-session).
- **`karousel-probe.js`** — injected into KWin, then **resident and
  self-driving**. It connects layout-changing signals (window added/removed,
  current desktop/activity changed, window activated, and per-window geometry /
  move-resize-finished / desktops / activities / minimized / skipTaskbar) and
  pushes the order back to the bridge **only when it actually changes**. It reads
  on-screen normal, non-minimized, taskbar windows on the current
  desktop+activity, sorts them by geometry (x then y), and emits
  `[{ internalId, resourceClass, caption }, ...]`. There is no QML `Timer` in
  this context (`Qt` is undefined), so instead of debouncing it dedupes: a push
  is skipped whenever the computed order is byte-identical to the last one.
- **`plasmoids/karousel.currentdesktop/`** — the Plasma applet; polls the order
  file every 250ms and reconciles its `ListModel` in place (keyed by
  `internalId`) so reorders animate.

### Why event-driven

The probe is loaded once and only pushes on real layout changes, so **the
machine is not woken while idle** — much better for laptop battery than the
earlier 500ms poll loop (which re-injected the probe ~2×/second around the clock;
that polling bridge measured ~25s CPU over 46min just for itself). When idle, the
order file does not change at all.

> **Tooltip caveat:** captions (the hover tooltip) refresh only when some wired
> signal fires for that window, not on every title change — e.g. a backgrounded
> browser's tooltip may lag the live page title until the next interaction. The
> icon order, the widget's actual purpose, is always current.

## Dependencies

```
sudo dnf install python3-dbus python3-gobject     # Fedora
# or: sudo apt install python3-dbus python3-gi    # Debian/Ubuntu
```

## Install

```sh
# 1. bridge + probe (probe must sit next to the bridge — the bridge resolves
#    its path relative to its own directory)
install -Dm755 dock/karousel-bridge.py  ~/.local/bin/karousel-bridge.py
install -Dm644 dock/karousel-probe.js   ~/.local/bin/karousel-probe.js

# 2. autostart the bridge on login
#    (edit the Exec path in the .desktop if your home dir differs)
install -Dm644 dock/karousel-bridge.desktop ~/.config/autostart/karousel-bridge.desktop

# 3. the Plasma widget
cp -r dock/plasmoids/karousel.currentdesktop \
      ~/.local/share/plasma/plasmoids/karousel.currentdesktop

# 4. start the bridge now (or just log out/in)
systemd-run --user --unit=karousel-bridge --collect python3 ~/.local/bin/karousel-bridge.py
```

Then add the **"Karousel Current Desktop"** widget to a panel.

## Verify

```sh
busctl --user list | grep karousel          # name owned
cat /tmp/karousel-order.json                 # current order JSON
plasmawindowed karousel.currentdesktop       # widget standalone (clean = no stderr)

# idle quiet (the point of event-driven): mtime must NOT advance while you don't
# touch anything
a=$(stat -c %y /tmp/karousel-order.json); sleep 5; b=$(stat -c %y /tmp/karousel-order.json)
[ "$a" = "$b" ] && echo "IDLE = quiet" || echo "still writing while idle"
```

Move/add/close a window or switch desktops → the file updates within ~1s.

## Notes / gotchas

- KWin does **not** hot-reload the packaged karousel script — but the bridge and
  probe iterate live (no relogin). Drive a probe by hand for testing:
  ```sh
  ID=$(busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting \
       loadScript ss "$HOME/.local/bin/karousel-probe.js" "testprobe" | grep -o '[0-9]*$')
  busctl --user call org.kde.KWin /Scripting/Script${ID} org.kde.kwin.Script run
  busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting unloadScript s "testprobe"
  ```
- Re-running an already-loaded script is a no-op; to re-execute you must
  `unloadScript` → `loadScript` → `run` (that is what the bridge's inject does).
- Run the daemon under systemd or autostart — a plain shell `&`/`setsid`
  background job gets it killed.
- To stop the bridge: `systemctl --user stop karousel-bridge`, or
  `pkill -f "[k]arousel-bridge.py"` (the bracket trick avoids the command
  self-matching and killing its own shell).

## Order-file JSON shape (bridge → widget contract)

A flat array, in display order, of objects:

```json
[ { "internalId": "{…}", "resourceClass": "firefox", "caption": "… — Mozilla Firefox" } ]
```

The widget keys reconciliation on `internalId`, uses
`resourceClass.toLowerCase()` as the icon name, and `caption` as the tooltip.
