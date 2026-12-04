/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * deleteAllFaster - Equicord userplugin
 * Adds a trash button in the chat bar (next to Silent Typing) that deletes
 * ALL of YOUR OWN messages in the current DM / group DM.
 * Click again while it's running to stop.
 */

import { ChatBarButton, ChatBarButtonFactory } from "@api/ChatButtons";
import definePlugin from "@utils/types";
import { Alerts, RestAPI, SelectedChannelStore, UserStore, useState } from "@webpack/common";

const DELETABLE_TYPES = new Set([0, 19, 20, 23]); // default, reply, slash cmd, etc.
const DELAY_MS = 350; // pause between deletes to stay under rate limits

let running = false;
let abort = false;

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function deleteOne(channelId: string, messageId: string): Promise<boolean> {
    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            await RestAPI.del({ url: `/channels/${channelId}/messages/${messageId}` });
            return true;
        } catch (e: any) {
            if (e?.status === 429) {
                const wait = ((e?.body?.retry_after ?? 1) as number) * 1000 + 100;
                await sleep(wait);
                continue;
            }
            return false; // already deleted / no permission / etc.
        }
    }
    return false;
}

async function purgeChannel(channelId: string) {
    const me = UserStore.getCurrentUser().id;
    let before: string | undefined;
    let deleted = 0;

    while (!abort) {
        const query: Record<string, any> = { limit: 100 };
        if (before) query.before = before;

        let msgs: any[];
        try {
            const res = await RestAPI.get({ url: `/channels/${channelId}/messages`, query, retries: 2 });
            msgs = res.body;
        } catch {
            break;
        }
        if (!msgs?.length) break;
        before = msgs[msgs.length - 1].id;

        for (const m of msgs) {
            if (abort) break;
            if (m.author?.id !== me || !DELETABLE_TYPES.has(m.type)) continue;
            if (await deleteOne(channelId, m.id)) deleted++;
            await sleep(DELAY_MS);
        }
    }
    return deleted;
}

const TrashIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ scale: "1.1" }}>
        <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm4 0v8h2v-8h-2z" />
    </svg>
);

const DeleteAllButton: ChatBarButtonFactory = ({ isMainChat }) => {
    const [busy, setBusy] = useState(false);
    if (!isMainChat) return null;

    const start = () => {
        const channelId = SelectedChannelStore.getChannelId();
        if (!channelId) return;

        Alerts.show({
            title: "Delete all your messages here?",
            body: "This permanently deletes every message YOU sent in this chat. It can't be undone. (Other people's messages can't be deleted.)",
            confirmText: "Delete everything",
            cancelText: "Cancel",
            confirmColor: "red",
            async onConfirm() {
                running = true;
                abort = false;
                setBusy(true);
                const count = await purgeChannel(channelId);
                const stopped = abort;
                running = false;
                abort = false;
                setBusy(false);
                Alerts.show({
                    title: stopped ? "Stopped" : "Done",
                    body: `Deleted ${count} of your messages.`,
                    confirmText: "OK"
                });
            }
        });
    };

    return (
        <ChatBarButton
            tooltip={busy ? "Stop deleting" : "Delete all my messages in this chat"}
            onClick={() => (running ? (abort = true) : start())}
        >
            <TrashIcon />
        </ChatBarButton>
    );
};

export default definePlugin({
    name: "deleteAllFaster",
    description: "Adds a button next to the chat bar that deletes all of your own messages in the current DM / group chat.",
    authors: [{ name: "polganin", id: 840715819864031313n }],

    chatBarButton: {
        icon: TrashIcon,
        render: DeleteAllButton
    }
});
