import Pusher from "pusher";
import type { PusherBroadcaster } from "@/lib/chess/online-service";

let cachedPusher: Pusher | null = null;

export function isPusherConfigured(): boolean {
  return Boolean(
    process.env.PUSHER_APP_ID &&
      process.env.NEXT_PUBLIC_PUSHER_KEY &&
      process.env.PUSHER_SECRET &&
      process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
  );
}

export function getPusherBroadcaster(): PusherBroadcaster {
  if (!isPusherConfigured()) {
    return {
      async trigger() {
        // No-op when Pusher sandbox keys are not configured in local/CI test mode
      },
      authorizeChannel(socketId, channel) {
        return { auth: `local:${socketId}:${channel}` };
      },
    };
  }

  if (!cachedPusher) {
    cachedPusher = new Pusher({
      appId: process.env.PUSHER_APP_ID!,
      key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET!,
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      useTLS: true,
    });
  }

  return {
    async trigger(channel, event, data) {
      await cachedPusher!.trigger(channel, event, data);
    },
    authorizeChannel(socketId, channel) {
      return cachedPusher!.authorizeChannel(socketId, channel);
    },
  };
}
