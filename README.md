# Karousel
Scrollable tiling Kwin script. Works especially well with ultrawide screens.
Use with [this](https://github.com/peterfajdiga/kwin4_effect_geometry_change) for animations.

https://github.com/peterfajdiga/karousel/assets/22796326/2ab62d18-09c7-45f9-8fda-e5e36b8d7a02

A scrollable tiling window manager tiles windows, but it does not maximize their widths. Instead, it leaves the width of windows to the user's control.
Windows are automatically centered when possible. And when running out of width, windows can be scrolled through horizontally.

Similar window managers include [PaperWM](https://github.com/paperwm/PaperWM),
[Niri](https://github.com/YaLTeR/niri), and
[Cardboard](https://gitlab.com/cardboardwm/cardboard).

## Dependencies
Karousel requires the following QML modules:
- QtQuick 6.0
- org.kde.kwin 3.0
- org.kde.notification 1.0

## Limitations
- Doesn't support multiple screens
- Doesn't support windows on all desktops
- Doesn't support windows on multiple activities

## Installation
First install the _org.kde.notification_ QML module (_qml-module-org-kde-notifications_ package on Ubuntu).

Then download the [latest release](https://github.com/peterfajdiga/karousel/releases/latest) and extract it into _~/.local/share/kwin/scripts/_.

Or clone the repo and run `make install` (requires npm, node, and tsc).

## Key bindings
The key bindings can be configured in KDE System Settings among KWin's own keyboard shortcuts.
Here's the default ones:
| Shortcut                 | Action                                                                                                                         |
| ---                      | ---                                                                                                                            |
| Meta+Space               | Toggle floating                                                                                                                |
| Meta+H                   | Move focus left                                                                                                                |
| Meta+L                   | Move focus right (Clashes with default KDE shortcuts, may require manual remapping)                                            |
| Meta+K                   | Move focus up (Clashes with default KDE shortcuts, may require manual remapping)                                               |
| Meta+J                   | Move focus down (Clashes with default KDE shortcuts, may require manual remapping)                                             |
| (unassigned)             | Move focus to the next window in grid                                                                                          |
| (unassigned)             | Move focus to the previous window in grid                                                                                      |
| Meta+Y                   | Move focus to start                                                                                                            |
| Meta+U                   | Move focus to end                                                                                                              |
| Meta+Shift+H             | Move window left (Moves window out of and into columns)                                                                        |
| Meta+Shift+L             | Move window right (Moves window out of and into columns)                                                                       |
| Meta+Shift+K             | Move window up                                                                                                                 |
| Meta+Shift+J             | Move window down                                                                                                               |
| (unassigned)             | Move window to the next position in grid                                                                                       |
| (unassigned)             | Move window to the previous position in grid                                                                                   |
| Meta+Shift+Y             | Move window to start                                                                                                           |
| Meta+Shift+U             | Move window to end                                                                                                             |
| (unassigned)             | Increase window height upwards                                                                                                 |
| (unassigned)             | Increase window height downwards                                                                                               |
| Meta+X                   | Toggle stacked layout for focused column (Only the active window visible)                                                      |
| Meta+Ctrl+H              | Move column left                                                                                                               |
| Meta+Ctrl+L              | Move column right                                                                                                              |
| Meta+Ctrl+Y              | Move column to start                                                                                                           |
| Meta+Ctrl+U              | Move column to end                                                                                                             |
| (unassigned)             | Move column to the next desktop                                                                                                |
| (unassigned)             | Move column to the previous desktop                                                                                            |
| Meta+Ctrl+=              | Increase column width                                                                                                          |
| Meta+Ctrl+-              | Decrease column width                                                                                                          |
| (unassigned)             | Increase column width to maximum                                                                                               |
| (unassigned)             | Decrease column width to minimum                                                                                               |
| (Meta+R)                 | Cycle through preset column widths (Clashes with default KDE shortcuts, may require manual remapping)                                                                                                                                       |
| (Meta+Shift+R)           | Cycle through preset column widths in reverse (Clashes with default KDE shortcuts, may require manual remapping)                                                                                                                                                                                                                       |
| (Meta+Ctrl+X)            | Equalize widths of visible columns (Clashes with default KDE shortcuts, may require manual remapping)                                                                                                                                                                                                                                  |
| Meta+Ctrl+J              | Squeeze left column onto the screen (Clashes with default KDE shortcuts, may require manual remapping)                         |
| Meta+Ctrl+K              | Squeeze right column onto the screen                                                                                           |
| Meta+Alt+Return          | Center focused window (Scrolls so that the focused window is centered in the screen)                                           |
| Alt+Shift+J              | Scroll one column to the left                                                                                                  |
| Alt+Shift+K              | Scroll one column to the right                                                                                                 |
| Alt+Shift+H              | Scroll left                                                                                                                    |
| Alt+Shift+L              | Scroll right                                                                                                                   |
| Alt+Shift+Y              | Scroll to start                                                                                                                |
| Alt+Shift+U              | Scroll to end                                                                                                                  |
| Meta+Ctrl+Return         | Move Karousel grid to the current screen                                                                                       |
| (unassigned)             | Move this and all following columns to the next desktop                                                                        |
| (unassigned)             | Move this and all following columns to the previous desktop                                                                    |
| Meta+[N]                 | Move focus to column N (Clashes with default KDE shortcuts, may require manual remapping)                                      |
| Meta+Shift+[N]           | Move window to column N (Requires manual remapping according to your keyboard layout, e.g. Meta+Shift+1 -> Meta+!)             |
| Meta+Shift+F[N]          | Move column to position N (Requires manual remapping according to your keyboard layout, e.g. Meta+Ctrl+Shift+1 -> Meta+Ctrl+!) |
| Meta+Ctrl+Shift+F[N]     | Move column to desktop N                                                                                                       |
| (Meta+Ctrl+Shift+Alt+F[N]) | Move this and all following columns to desktop N                                                                               |

> Edit by linushuan at 6/25/26