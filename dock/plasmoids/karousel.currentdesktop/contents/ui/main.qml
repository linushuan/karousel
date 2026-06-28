import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.plasma5support as Plasma5Support
import org.kde.plasma.components as PlasmaComponents3
import org.kde.kirigami as Kirigami

PlasmoidItem {
    id: root

    readonly property string orderFile: "/tmp/karousel-order.json"
    readonly property string readCmd: "cat " + orderFile + " 2>/dev/null"

    Layout.fillHeight: true
    Layout.preferredWidth: row.implicitWidth
    Layout.minimumWidth: row.implicitWidth
    Layout.maximumWidth: row.implicitWidth

    ListModel { id: windowModel }

    property string lastJson: ""

    // Reconcile the model in place (move/insert/remove keyed by internalId) so
    // reordering animates via the Row `move` transition, instead of clearing and
    // rebuilding (which destroys delegates and kills the animation).
    function updateModel(jsonText) {
        const text = (jsonText || "").trim();
        if (text === lastJson) {
            return; // unchanged since last poll; nothing to do
        }
        lastJson = text;

        let arr = [];
        if (text.length > 0) {
            try {
                arr = JSON.parse(text);
            } catch (e) {
                return; // not valid JSON yet (e.g. partial write) — keep current view
            }
        }
        if (!Array.isArray(arr)) {
            return;
        }

        const ids = arr.map(function (w) { return w.internalId; });

        for (let i = windowModel.count - 1; i >= 0; i--) {
            if (ids.indexOf(windowModel.get(i).internalId) === -1) {
                windowModel.remove(i);
            }
        }

        for (let i = 0; i < arr.length; i++) {
            const w = arr[i];
            const rc = (w.resourceClass || "").toLowerCase();
            const cap = w.caption || "";

            let cur = -1;
            for (let j = i; j < windowModel.count; j++) {
                if (windowModel.get(j).internalId === w.internalId) {
                    cur = j;
                    break;
                }
            }

            if (cur === -1) {
                windowModel.insert(i, { internalId: w.internalId, resourceClass: rc, caption: cap });
            } else {
                if (cur !== i) {
                    windowModel.move(cur, i, 1);
                }
                if (windowModel.get(i).resourceClass !== rc) {
                    windowModel.setProperty(i, "resourceClass", rc);
                }
                if (windowModel.get(i).caption !== cap) {
                    windowModel.setProperty(i, "caption", cap);
                }
            }
        }
    }

    // Poll the order file. The Plasma `executable` engine only delivers stdout
    // when a process exits, so a long-lived `inotifywait -m` never reports — and
    // re-arming the same source inside onNewData re-delivers cached output
    // synchronously, recursing until the stack overflows. Polling cat is simple
    // and robust; updateModel() no-ops when the content is unchanged.
    Plasma5Support.DataSource {
        id: orderSource
        engine: "executable"
        connectedSources: [root.readCmd]
        interval: 250
        onNewData: function (sourceName, data) {
            root.updateModel(data["stdout"]);
        }
    }

    Row {
        id: row
        height: parent.height
        anchors.verticalCenter: parent.verticalCenter
        spacing: Kirigami.Units.smallSpacing

        move: Transition { NumberAnimation { properties: "x"; duration: 150; easing.type: Easing.InOutQuad } }
        add: Transition { NumberAnimation { properties: "x"; duration: 150; easing.type: Easing.InOutQuad } }

        Rectangle {
            width: 1
            height: row.height
            color: Kirigami.Theme.textColor
            opacity: 0.4
        }

        Repeater {
            model: windowModel

            delegate: Kirigami.Icon {
                height: row.height
                width: height
                source: model.resourceClass
                active: hoverHandler.hovered

                HoverHandler { id: hoverHandler }

                PlasmaComponents3.ToolTip {
                    text: model.caption
                    visible: hoverHandler.hovered && model.caption.length > 0
                }
            }
        }

        Rectangle {
            width: 1
            height: row.height
            color: Kirigami.Theme.textColor
            opacity: 0.4
        }
    }
}
