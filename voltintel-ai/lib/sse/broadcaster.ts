import { getChannelSnapshot } from "@/lib/services/module-data";
import { simulationEventBus, type SimulationBusEvent } from "@/lib/simulation/event-bus";

type Client = {
  id: string;
  channels: Set<string>;
  send: (eventName: string, data: unknown) => void;
};

const globalForBroadcaster = globalThis as unknown as {
  voltintelSseClients?: Map<string, Client>;
  voltintelSseSubscribed?: boolean;
};

const clients = globalForBroadcaster.voltintelSseClients ?? new Map<string, Client>();
globalForBroadcaster.voltintelSseClients = clients;

function clientWants(client: Client, event: SimulationBusEvent) {
  return client.channels.has(event.channel) || (event.channel.startsWith("digital-twin:") && client.channels.has(event.channel));
}

function broadcast(event: SimulationBusEvent) {
  for (const client of clients.values()) {
    if (clientWants(client, event)) {
      client.send("update", event);
    }
  }
}

if (!globalForBroadcaster.voltintelSseSubscribed) {
  simulationEventBus.onEvent(broadcast);
  globalForBroadcaster.voltintelSseSubscribed = true;
}

export function registerSseClient(channels: string[], send: Client["send"]) {
  const id = crypto.randomUUID();
  clients.set(id, { id, channels: new Set(channels), send });
  return () => {
    clients.delete(id);
  };
}

export async function getInitialSnapshot(channels: string[]) {
  const entries = await Promise.all(channels.map(async (channel) => [channel, await getChannelSnapshot(channel)] as const));
  return Object.fromEntries(entries);
}

export function encodeSse(eventName: string, data: unknown) {
  return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
}
