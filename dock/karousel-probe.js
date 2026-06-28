// karousel-probe.js (event-driven) — loaded ONCE by the bridge via
// loadScript+run, then self-driving: it stays resident and pushes the on-screen
// tiled-window order to the bridge only when the layout actually changes. This
// replaces the old 500ms poll churn, so the machine is not woken several times a
// second while idle (much better for laptop battery).
//
// callDBus works from this on-demand-loaded context (unlike karousel's packaged
// script context on Plasma 6.7.x), and — verified on 6.7.1 — such a script
// PERSISTS after run() with its signal connections alive, and callDBus works
// from a signal handler. There is no QML Timer in this context (Qt is undefined),
// so instead of debouncing we dedupe: pushOrder() skips the callDBus whenever the
// computed order is byte-identical to the last one pushed. Order changes are
// infrequent even mid-drag, so this keeps pushes rare without a timer.
//
// Emits the exact shape the widget parses: [{ internalId, resourceClass, caption }].
(function () {
    var lastJson = "";

    function computeOrder() {
        var wins = (typeof workspace.windowList === "function")
            ? workspace.windowList()
            : workspace.windows;

        var curDesk = workspace.currentDesktop;
        var curDeskId = curDesk ? curDesk.id : null;
        var curAct = workspace.currentActivity;

        var rows = [];
        for (var i = 0; i < wins.length; i++) {
            var w = wins[i];
            if (!w.normalWindow || w.minimized || w.skipTaskbar) {
                continue;
            }

            // current desktop (empty desktops array => on all desktops)
            if (curDeskId !== null && w.desktops && w.desktops.length > 0) {
                var onDesk = false;
                for (var d = 0; d < w.desktops.length; d++) {
                    if (w.desktops[d] && w.desktops[d].id === curDeskId) {
                        onDesk = true;
                        break;
                    }
                }
                if (!onDesk) {
                    continue;
                }
            }

            // current activity (empty activities array => on all activities)
            if (curAct && w.activities && w.activities.length > 0) {
                if (w.activities.indexOf(curAct) === -1) {
                    continue;
                }
            }

            var g = w.frameGeometry;
            rows.push({
                internalId: String(w.internalId),
                resourceClass: String(w.resourceClass),
                caption: String(w.caption),
                _x: g.x,
                _y: g.y,
            });
        }

        rows.sort(function (a, b) {
            if (a._x !== b._x) {
                return a._x - b._x;
            }
            return a._y - b._y;
        });

        var out = [];
        for (var k = 0; k < rows.length; k++) {
            out.push({
                internalId: rows[k].internalId,
                resourceClass: rows[k].resourceClass,
                caption: rows[k].caption,
            });
        }
        return out;
    }

    function pushOrder() {
        var json = JSON.stringify(computeOrder());
        if (json === lastJson) {
            return; // unchanged — don't wake the bridge/widget
        }
        lastJson = json;
        callDBus(
            "org.karousel.Bridge",
            "/Bridge",
            "org.karousel.Bridge",
            "UpdateOrder",
            json,
        );
    }

    function connect(sig) {
        if (sig && typeof sig.connect === "function") {
            sig.connect(pushOrder);
        }
    }

    // Per-window signals that can change the order or which windows are shown.
    function wireWindow(w) {
        if (!w) {
            return;
        }
        connect(w.frameGeometryChanged);
        connect(w.interactiveMoveResizeFinished);
        connect(w.desktopsChanged);
        connect(w.activitiesChanged);
        connect(w.minimizedChanged);
        connect(w.skipTaskbarChanged);
    }

    // Wire every existing window.
    var existing = (typeof workspace.windowList === "function")
        ? workspace.windowList()
        : workspace.windows;
    for (var i = 0; i < existing.length; i++) {
        wireWindow(existing[i]);
    }

    // Wire windows added later, and react to add/remove/desktop/activity/focus.
    if (workspace.windowAdded && typeof workspace.windowAdded.connect === "function") {
        workspace.windowAdded.connect(function (w) {
            wireWindow(w);
            pushOrder();
        });
    }
    connect(workspace.windowRemoved);
    connect(workspace.currentDesktopChanged);
    connect(workspace.currentActivityChanged);
    connect(workspace.windowActivated);

    // Initial push so the widget is populated as soon as the probe loads.
    pushOrder();
})();
