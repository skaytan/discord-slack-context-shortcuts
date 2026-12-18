# SlackContextShortcuts (BetterDiscord Plugin)

Adds Slack-style single-key keyboard shortcuts when you right-click a message in Discord to open the message context menu.

## Default Shortcuts

When the message context menu is open:

| Key | Action | Notes |
| --- | --- | --- |
| `E` | Edit Message | Works on messages you sent |
| `R` | React to Message | Opens the reaction emoji picker |
| `T` | Reply in Thread | Creates or opens the message's thread |
| `P` | Pin / Unpin Message | Pins or unpins the message (if permitted) |
| `F` | Forward Message | Opens Discord's forward message modal |
| `U` | Mark Unread | Marks the channel unread from that message |
| `C` | Copy Text | Copies the message text to your clipboard |
| `Delete` | Delete Message | Deletes the message (shows confirmation if applicable) |

### Optional Extra Shortcuts (Off by Default)

You can enable and customize these in **BetterDiscord -> Plugins -> SlackContextShortcuts -> Settings**:

- `Q` — Inline Reply (Discord's standard quote reply)
- `L` — Copy Message Link

All shortcut keys and right-aligned Slack-style shortcut labels (`E`, `R`, `T`, etc. on the right side of the context menu) can be toggled or rebound in the plugin settings panel.

## Installing on Windows BetterDiscord

1. Copy `SlackContextShortcuts.plugin.js` into your Windows BetterDiscord plugins folder:
   - Press `Win + R`, paste `%AppData%\BetterDiscord\plugins`, and press **Enter** (or open **Discord Settings -> BetterDiscord -> Plugins -> Open Plugins Folder**).
   - Place `SlackContextShortcuts.plugin.js` inside that folder.
2. In Discord, open **Settings -> BetterDiscord -> Plugins**.
3. Enable **SlackContextShortcuts**.
