type Draft = {
  action: "send";
  client_message_id: string;
  body: string;
  reply_to: string | null;
  attachment_id?: string | null;
};

export const queuePrefix = (account: string, conversation: string) =>
  `findotrip.chat.${account}.${conversation}.`;

export function pending(storage: Storage, prefix: string) {
  const drafts: [key: string, draft: Draft][] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const draft = JSON.parse(storage.getItem(key) ?? "null") as Draft | null;
      if (
        draft?.action === "send" &&
        draft.client_message_id === key.slice(prefix.length) &&
        typeof draft.body === "string" &&
        (draft.reply_to === null || typeof draft.reply_to === "string") &&
        (draft.attachment_id == null || typeof draft.attachment_id === "string")
      ) {
        drafts.push([key, draft]);
      }
    } catch {
      // Corrupt browser data cannot become a message.
    }
  }
  return drafts;
}

export function enqueue(storage: Storage, prefix: string, draft: Draft) {
  if (pending(storage, prefix).length >= 20) return false;
  storage.setItem(prefix + draft.client_message_id, JSON.stringify(draft));
  return true;
}

export async function deliver(
  storage: Storage,
  prefix: string,
  send: (draft: Draft) => Promise<Response>,
) {
  let delivered = 0;
  for (const [key, draft] of pending(storage, prefix)) {
    const response = await send(draft);
    if (!response.ok) break;
    storage.removeItem(key);
    delivered++;
  }
  return delivered;
}
