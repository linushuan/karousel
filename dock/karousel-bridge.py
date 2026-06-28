#!/usr/bin/env python3
"""Karousel bridge (event-driven).

Two jobs:
  1. Serve org.karousel.Bridge.UpdateOrder(s): write the JSON it receives to
     ORDER_FILE (the Plasma "Current Desktop" widget polls that file).
  2. Inject PROBE_JS into KWin ONCE via loadScript+run. The probe then stays
     resident and pushes the order back via UpdateOrder only when the layout
     actually changes — no poll loop, so the machine is not woken several times a
     second while idle. (callDBus does NOT work from the packaged karousel script
     on Plasma 6.7.x, but DOES from a script loaded on demand via loadScript, and
     such a script persists after run() with its signal connections alive.)

A slow watchdog re-injects the probe periodically as cheap insurance against the
probe being lost (e.g. KWin replaced mid-session). Re-running an already-loaded
script is a no-op, so each (re)inject must unload then load+run.
"""
import os

import dbus
import dbus.service
from dbus.mainloop.glib import DBusGMainLoop
from gi.repository import GLib

BRIDGE_SERVICE = "org.karousel.Bridge"
BRIDGE_PATH = "/Bridge"
ORDER_FILE = "/tmp/karousel-order.json"

PROBE_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "karousel-probe.js")
PROBE_NAME = "karouselprobe"
STARTUP_RETRY_MS = 1000   # retry the first inject until KWin answers
WATCHDOG_MS = 180000      # re-inject the resident probe every 3 min (insurance)

KWIN_SERVICE = "org.kde.KWin"
SCRIPTING_PATH = "/Scripting"
SCRIPTING_IFACE = "org.kde.kwin.Scripting"
SCRIPT_IFACE = "org.kde.kwin.Script"


class KarouselBridge(dbus.service.Object):
    def __init__(self, bus):
        super().__init__(bus, BRIDGE_PATH)
        self._bus = bus

    @dbus.service.method(BRIDGE_SERVICE, in_signature="s", out_signature="")
    def UpdateOrder(self, json_str: str):
        # Write atomically so the widget never reads a half-written file.
        tmp = ORDER_FILE + ".tmp"
        with open(tmp, "w") as f:
            f.write(str(json_str))
        os.replace(tmp, ORDER_FILE)

    def inject(self) -> bool:
        """(Re)load and run the resident probe. Returns True on success."""
        try:
            scripting = dbus.Interface(
                self._bus.get_object(KWIN_SERVICE, SCRIPTING_PATH),
                SCRIPTING_IFACE,
            )
            # Drop any previous instance first (re-running a loaded script no-ops).
            try:
                scripting.unloadScript(PROBE_NAME, signature="s")
            except dbus.DBusException:
                pass
            # loadScript is overloaded (s / ss); pin the two-arg signature so
            # python-dbus doesn't mis-pick the one-arg variant.
            script_id = int(scripting.loadScript(PROBE_JS, PROBE_NAME, signature="ss"))
            script = dbus.Interface(
                self._bus.get_object(KWIN_SERVICE, "%s/Script%d" % (SCRIPTING_PATH, script_id)),
                SCRIPT_IFACE,
            )
            script.run()
            return True
        except dbus.DBusException:
            return False

    def startup_inject(self) -> bool:
        # KWin may still be starting up; keep retrying until the first inject lands.
        if self.inject():
            return False  # success — stop this retry timer
        return True       # not ready — try again next tick

    def watchdog(self) -> bool:
        self.inject()
        return True       # keep the watchdog alive


def main():
    DBusGMainLoop(set_as_default=True)
    bus = dbus.SessionBus()
    bus.request_name(BRIDGE_SERVICE)
    bridge = KarouselBridge(bus)
    GLib.timeout_add(STARTUP_RETRY_MS, bridge.startup_inject)
    GLib.timeout_add(WATCHDOG_MS, bridge.watchdog)
    GLib.MainLoop().run()


if __name__ == "__main__":
    main()
