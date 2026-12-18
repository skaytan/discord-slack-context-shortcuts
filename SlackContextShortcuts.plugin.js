/**
 * @name SlackContextShortcuts
 * @author benmead
 * @description Adds Slack-style keyboard shortcuts (E to edit, R to react, T to reply in thread, P to pin, F to forward, U to mark unread, C to copy text, Delete to delete) when the Discord message context menu is open.
 * @version 1.0.0
 */

const PLUGIN_NAME = "SlackContextShortcuts";

const MENU_STYLES = `
#message[role="menu"] [role="menuitem"] [class^="label_"],
#message[role="menu"] [role="menuitem"] [class*=" label_"],
#message[role="menu"] [role="menuitem"] *:has(> .scs-label-row) {
    flex: 1 1 auto;
    min-width: 0;
}

#message[role="menu"] [role="menuitem"] .scs-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: 24px;
}

#message[role="menu"] [role="menuitem"] .scs-label-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

#message[role="menu"] [role="menuitem"] .scs-shortcut {
    margin-left: auto;
    flex-shrink: 0;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.02em;
    color: var(--text-muted, rgba(255, 255, 255, 0.5));
    text-align: right;
}

#message[role="menu"] [role="menuitem"][class*="focused"] .scs-shortcut,
#message[role="menu"] [role="menuitem"]:hover .scs-shortcut {
    color: currentColor;
    opacity: 0.85;
}
`;

const ACTION_DEFINITIONS = [
    {
        id: "edit",
        category: "slack",
        name: "Edit Message",
        note: "Edit the selected message (when authored by you).",
        defaultKey: "e",
        defaultEnabled: true,
        menuIds: ["edit"],
        labelPatterns: [/^edit(\s+message)?$/i]
    },
    {
        id: "react",
        category: "slack",
        name: "React to Message",
        note: "Open the reaction emoji picker for the selected message.",
        defaultKey: "r",
        defaultEnabled: true,
        menuIds: ["add-reaction"],
        labelPatterns: [/^add\s+reaction$/i]
    },
    {
        id: "thread",
        category: "slack",
        name: "Reply in Thread",
        note: "Create or open a thread on the selected message.",
        defaultKey: "t",
        defaultEnabled: true,
        menuIds: ["thread", "create-thread", "open-thread", "view-thread"],
        labelPatterns: [/^(create|open|view)\s+thread$/i]
    },
    {
        id: "pin",
        category: "slack",
        name: "Pin / Unpin Message",
        note: "Pin or unpin the selected message.",
        defaultKey: "p",
        defaultEnabled: true,
        menuIds: ["pin", "unpin"],
        labelPatterns: [/^(un)?pin(\s+message)?$/i]
    },
    {
        id: "forward",
        category: "slack",
        name: "Forward Message",
        note: "Forward the selected message.",
        defaultKey: "f",
        defaultEnabled: true,
        menuIds: ["forward"],
        labelPatterns: [/^forward(\s+message)?$/i]
    },
    {
        id: "unread",
        category: "slack",
        name: "Mark Unread",
        note: "Mark the channel unread from the selected message.",
        defaultKey: "u",
        defaultEnabled: true,
        menuIds: ["mark-unread"],
        labelPatterns: [/^mark\s+unread$/i]
    },
    {
        id: "copyText",
        category: "slack",
        name: "Copy Text",
        note: "Copy the text of the selected message.",
        defaultKey: "c",
        defaultEnabled: true,
        menuIds: ["copy-text"],
        labelPatterns: [/^copy\s+text$/i]
    },
    {
        id: "delete",
        category: "slack",
        name: "Delete Message",
        note: "Delete the selected message (opens confirmation if required).",
        defaultKey: "delete",
        defaultEnabled: true,
        menuIds: ["delete"],
        labelPatterns: [/^delete(\s+message)?$/i]
    },
    {
        id: "reply",
        category: "extra",
        name: "Inline Reply",
        note: "Start a standard Discord inline reply to the selected message.",
        defaultKey: "q",
        defaultEnabled: false,
        menuIds: ["reply"],
        labelPatterns: [/^reply$/i]
    },
    {
        id: "copyLink",
        category: "extra",
        name: "Copy Message Link",
        note: "Copy a direct link to the selected message.",
        defaultKey: "l",
        defaultEnabled: false,
        menuIds: ["copy-link"],
        labelPatterns: [/^copy\s+message\s+link$/i]
    }
];

function buildDefaultSettings() {
    const shortcuts = {};
    for (const def of ACTION_DEFINITIONS) {
        shortcuts[def.id] = {
            enabled: def.defaultEnabled,
            key: def.defaultKey
        };
    }
    return {
        showHints: true,
        shortcuts
    };
}

function normalizeKeyName(raw) {
    if (typeof raw !== "string") return "";
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed) return "";
    if (trimmed === "del") return "delete";
    return trimmed;
}

function formatKeyHint(key) {
    const normalized = normalizeKeyName(key);
    if (!normalized) return "";
    if (normalized === "delete") return "Del";
    if (normalized === "backspace") return "Backspace";
    if (normalized === "enter") return "Enter";
    if (normalized === " ") return "Space";
    if (normalized.length === 1) return normalized.toUpperCase();
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function extractText(value) {
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    if (Array.isArray(value)) return value.map(extractText).join("");
    if (value && typeof value === "object" && value.props) {
        if (value.props.className === "scs-shortcut") return "";
        return extractText(value.props.children ?? value.props.label);
    }
    return "";
}

function stripShortcutSuffix(text) {
    return text.replace(/\s*\[[^\]]+\]\s*$/, "").trim();
}

function appendShortcutToLabel(label, hint) {
    if (!label || !hint) return label;
    if (BdApi.React.isValidElement(label) && label.props?.["data-scs-annotated"]) {
        return label;
    }
    const currentText = extractText(label).trim();
    if (!currentText) return label;

    return BdApi.React.createElement(
        "span",
        { className: "scs-label-row", "data-scs-annotated": "true" },
        BdApi.React.createElement("span", { className: "scs-label-text" }, label),
        BdApi.React.createElement("span", { className: "scs-shortcut", "aria-hidden": "true" }, hint)
    );
}

function isEditableElement(target) {
    if (!target || typeof target.closest !== "function") return false;
    return Boolean(target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
}

function createSyntheticClickEvent() {
    return new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        view: window
    });
}

module.exports = class SlackContextShortcuts {
    constructor() {
        this.settings = buildDefaultSettings();
        this.unpatchContextMenu = null;
        this.activeMenu = null;
        this.boundOnKeyDown = this.onKeyDown.bind(this);
    }

    start() {
        this.loadSettings();
        BdApi.DOM?.addStyle?.(PLUGIN_NAME, MENU_STYLES);
        this.patchMessageContextMenu();
        document.addEventListener("keydown", this.boundOnKeyDown, { capture: true });
    }

    stop() {
        document.removeEventListener("keydown", this.boundOnKeyDown, { capture: true });
        if (typeof this.unpatchContextMenu === "function") {
            this.unpatchContextMenu();
            this.unpatchContextMenu = null;
        }
        BdApi.DOM?.removeStyle?.(PLUGIN_NAME);
        this.activeMenu = null;
    }

    loadSettings() {
        const defaults = buildDefaultSettings();
        const saved = BdApi.Data.load(PLUGIN_NAME, "settings") || {};
        this.settings = {
            showHints: typeof saved.showHints === "boolean" ? saved.showHints : defaults.showHints,
            shortcuts: { ...defaults.shortcuts }
        };

        if (saved.shortcuts && typeof saved.shortcuts === "object") {
            for (const def of ACTION_DEFINITIONS) {
                const entry = saved.shortcuts[def.id];
                if (entry && typeof entry === "object") {
                    this.settings.shortcuts[def.id] = {
                        enabled: typeof entry.enabled === "boolean" ? entry.enabled : def.defaultEnabled,
                        key: normalizeKeyName(entry.key) || def.defaultKey
                    };
                }
            }
        }
    }

    saveSettings() {
        BdApi.Data.save(PLUGIN_NAME, "settings", this.settings);
    }

    getActionForMenuItem(id, labelText) {
        for (const def of ACTION_DEFINITIONS) {
            const config = this.settings.shortcuts[def.id];
            if (!config?.enabled || !config.key) continue;
            if (id && def.menuIds.includes(id)) return def;
        }
        if (labelText) {
            const cleanLabel = stripShortcutSuffix(labelText);
            for (const def of ACTION_DEFINITIONS) {
                const config = this.settings.shortcuts[def.id];
                if (!config?.enabled || !config.key) continue;
                if (def.labelPatterns.some((pattern) => pattern.test(cleanLabel))) {
                    return def;
                }
            }
        }
        return null;
    }

    patchMessageContextMenu() {
        if (typeof this.unpatchContextMenu === "function") {
            this.unpatchContextMenu();
        }

        this.unpatchContextMenu = BdApi.ContextMenu.patch("message", (ret, props) => {
            const itemsById = new Map();
            const itemsList = [];

            const walkAndAnnotate = (node) => {
                if (Array.isArray(node)) {
                    for (let i = 0; i < node.length; i++) {
                        const updated = walkAndAnnotate(node[i]);
                        if (updated !== node[i] && Object.isExtensible(node)) {
                            node[i] = updated;
                        }
                    }
                    return node;
                }

                if (!BdApi.React.isValidElement(node)) {
                    return node;
                }

                const nodeProps = node.props || {};
                const itemId = typeof nodeProps.id === "string" ? nodeProps.id : null;
                const labelText = extractText(nodeProps.label);

                if (itemId || typeof nodeProps.action === "function") {
                    const entry = {
                        id: itemId,
                        label: labelText,
                        props: nodeProps
                    };
                    if (itemId) itemsById.set(itemId, entry);
                    itemsList.push(entry);
                }

                let updatedChildren = nodeProps.children;
                if (Array.isArray(nodeProps.children)) {
                    if (Object.isExtensible(nodeProps.children)) {
                        walkAndAnnotate(nodeProps.children);
                    } else {
                        const copy = [...nodeProps.children];
                        walkAndAnnotate(copy);
                        updatedChildren = copy;
                    }
                } else if (nodeProps.children !== undefined) {
                    updatedChildren = walkAndAnnotate(nodeProps.children);
                }

                let updatedLabel = null;
                if (this.settings.showHints && nodeProps.label && !nodeProps.disabled) {
                    const matchedAction = this.getActionForMenuItem(itemId, labelText);
                    if (matchedAction) {
                        const hint = formatKeyHint(this.settings.shortcuts[matchedAction.id]?.key);
                        const annotatedLabel = appendShortcutToLabel(nodeProps.label, hint);
                        if (annotatedLabel !== nodeProps.label) {
                            updatedLabel = annotatedLabel;
                        }
                    }
                }

                const childrenChanged = updatedChildren !== nodeProps.children;
                if (updatedLabel || childrenChanged) {
                    const overrideProps = {};
                    if (updatedLabel) overrideProps.label = updatedLabel;
                    if (childrenChanged) overrideProps.children = updatedChildren;
                    return BdApi.React.cloneElement(node, overrideProps);
                }

                return node;
            };

            walkAndAnnotate(ret);

            this.activeMenu = {
                message: props?.message || null,
                channel: props?.channel || null,
                itemsById,
                itemsList
            };
        });
    }

    getOpenMessageMenuElement() {
        return document.querySelector('#message[role="menu"], [role="menu"]#message');
    }

    onKeyDown(event) {
        if (event.repeat) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (isEditableElement(event.target)) return;

        const menuEl = this.getOpenMessageMenuElement();
        if (!menuEl) {
            this.activeMenu = null;
            return;
        }

        const pressedKey = normalizeKeyName(event.key);
        if (!pressedKey) return;

        const matchedAction = ACTION_DEFINITIONS.find((def) => {
            const config = this.settings.shortcuts[def.id];
            return config?.enabled && normalizeKeyName(config.key) === pressedKey;
        });

        if (!matchedAction) return;

        const targetItem = this.findMenuItemForAction(matchedAction);
        const domItem = this.findDomItemForAction(menuEl, matchedAction, targetItem);

        if (!targetItem && !domItem) return;
        if (targetItem?.props?.disabled) return;
        if (domItem?.getAttribute("aria-disabled") === "true") return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        const contextSnapshot = this.activeMenu;
        setTimeout(() => {
            this.executeAction(matchedAction, targetItem, domItem, contextSnapshot);
        }, 0);
    }

    findMenuItemForAction(actionDef) {
        if (!this.activeMenu) return null;

        for (const id of actionDef.menuIds) {
            const found = this.activeMenu.itemsById.get(id);
            if (found) return found;
        }

        for (const entry of this.activeMenu.itemsList) {
            if (entry.label) {
                const cleanLabel = stripShortcutSuffix(entry.label);
                if (actionDef.labelPatterns.some((pattern) => pattern.test(cleanLabel))) {
                    return entry;
                }
            }
        }

        return null;
    }

    findDomItemForAction(menuEl, actionDef, targetItem) {
        if (!menuEl) return null;

        const candidateIds = targetItem?.id
            ? [targetItem.id, ...actionDef.menuIds]
            : actionDef.menuIds;

        for (const id of candidateIds) {
            const el = menuEl.querySelector(`[id="message-${CSS.escape(id)}"]`);
            if (el) return el;
        }

        const menuItems = menuEl.querySelectorAll('[role="menuitem"]');
        for (const el of menuItems) {
            const labelEl = el.querySelector('.scs-label-text, [class*="label"]');
            const text = stripShortcutSuffix((labelEl ? labelEl.textContent : el.textContent) || "");
            if (actionDef.labelPatterns.some((pattern) => pattern.test(text))) {
                return el;
            }
        }

        return null;
    }

    closeContextMenu() {
        if (typeof BdApi.ContextMenu?.close === "function") {
            BdApi.ContextMenu.close();
        }
        if (this.getOpenMessageMenuElement()) {
            document.dispatchEvent(
                new KeyboardEvent("keydown", {
                    key: "Escape",
                    code: "Escape",
                    keyCode: 27,
                    which: 27,
                    bubbles: true,
                    cancelable: true
                })
            );
        }
        this.activeMenu = null;
    }

    executeAction(actionDef, targetItem, domItem, contextSnapshot) {
        if (actionDef.id === "react") {
            this.executeReactionPicker(targetItem, domItem, contextSnapshot);
            return;
        }

        if (domItem && typeof domItem.click === "function") {
            domItem.click();
            this.activeMenu = null;
            return;
        }

        if (typeof targetItem?.props?.action === "function") {
            this.closeContextMenu();
            targetItem.props.action(createSyntheticClickEvent());
        }
    }

    findSubmenuActionItem(node, pattern) {
        if (!node) return null;
        if (Array.isArray(node)) {
            for (const child of node) {
                const match = this.findSubmenuActionItem(child, pattern);
                if (match) return match;
            }
            return null;
        }
        if (!BdApi.React.isValidElement(node)) return null;

        const nodeProps = node.props || {};
        const label = extractText(nodeProps.label);
        const id = typeof nodeProps.id === "string" ? nodeProps.id : "";

        if (typeof nodeProps.action === "function") {
            if (pattern.test(id) || pattern.test(label)) {
                return nodeProps;
            }
        }

        if (nodeProps.children) {
            return this.findSubmenuActionItem(nodeProps.children, pattern);
        }
        return null;
    }

    findMessageElement(message, channel) {
        if (!message?.id) return null;
        if (channel?.id) {
            const byPair = document.querySelector(
                `[data-list-item-id="chat-messages___${CSS.escape(channel.id)}-${CSS.escape(message.id)}"], ` +
                `#chat-messages-${CSS.escape(channel.id)}-${CSS.escape(message.id)}`
            );
            if (byPair) return byPair;
        }
        return document.querySelector(`[data-list-item-id$="-${CSS.escape(message.id)}"]`);
    }

    executeReactionPicker(targetItem, domItem, contextSnapshot) {
        const moreReactionItem = this.findSubmenuActionItem(
            targetItem?.props?.children,
            /more|other|picker/i
        );
        if (typeof moreReactionItem?.action === "function") {
            this.closeContextMenu();
            moreReactionItem.action(createSyntheticClickEvent());
            return;
        }

        if (typeof targetItem?.props?.action === "function") {
            this.closeContextMenu();
            targetItem.props.action(createSyntheticClickEvent());
            return;
        }

        if (domItem && typeof domItem.click === "function") {
            domItem.click();
            if (!this.getOpenMessageMenuElement()) {
                this.activeMenu = null;
                return;
            }
        }

        this.closeContextMenu();

        requestAnimationFrame(() => {
            const messageEl = this.findMessageElement(
                contextSnapshot?.message,
                contextSnapshot?.channel
            );
            if (!messageEl) return;

            messageEl.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
            messageEl.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));

            requestAnimationFrame(() => {
                const reactBtn = messageEl.querySelector(
                    '[aria-label="Add Reaction"], [aria-label*="Add Reaction" i]'
                );
                if (reactBtn && typeof reactBtn.click === "function") {
                    reactBtn.click();
                }
            });
        });
    }

    getSettingsPanel() {
        const buildActionSettings = (category) => {
            const items = [];
            for (const def of ACTION_DEFINITIONS.filter((d) => d.category === category)) {
                const current = this.settings.shortcuts[def.id];
                items.push({
                    type: "switch",
                    id: `${def.id}.enabled`,
                    name: `${def.name} (${formatKeyHint(current.key)})`,
                    note: def.note,
                    value: current.enabled
                });
                items.push({
                    type: "textbox",
                    id: `${def.id}.key`,
                    name: `${def.name} Key`,
                    note: `Single key or "delete" (default: ${formatKeyHint(def.defaultKey)}).`,
                    value: current.key,
                    placeholder: def.defaultKey
                });
            }
            return items;
        };

        return BdApi.UI.buildSettingsPanel({
            settings: [
                {
                    type: "switch",
                    id: "showHints",
                    name: "Show Right-Aligned Shortcut Labels",
                    note: "Display Slack-style shortcut keys (E, R, T, etc.) on the right side of message context menu items.",
                    value: this.settings.showHints
                },
                {
                    type: "category",
                    id: "slack",
                    name: "Slack Message Shortcuts",
                    collapsible: true,
                    shown: true,
                    settings: buildActionSettings("slack")
                },
                {
                    type: "category",
                    id: "extra",
                    name: "Extra Discord Shortcuts (Optional)",
                    collapsible: true,
                    shown: false,
                    settings: buildActionSettings("extra")
                }
            ],
            onChange: (_category, id, value) => {
                if (id === "showHints") {
                    this.settings.showHints = Boolean(value);
                    this.saveSettings();
                    return;
                }

                const [actionId, prop] = id.split(".");
                if (!this.settings.shortcuts[actionId]) return;

                if (prop === "enabled") {
                    this.settings.shortcuts[actionId].enabled = Boolean(value);
                } else if (prop === "key") {
                    const normalized = normalizeKeyName(value);
                    if (normalized) {
                        this.settings.shortcuts[actionId].key = normalized;
                    }
                }
                this.saveSettings();
            }
        });
    }
};
