type Item = {
  id: number;
  name: string;
  env: "prod" | "staging" | "dev";
  status: "ok" | "warn" | "bad" | "info";
  progress: number;
};

type Settings = {
  project: string;
  region: string;
  notes: string;
  autoSync: boolean;
  strictMode: boolean;
};

let nextId = 7;

const state: { progress: number; settings: Settings; items: Item[] } = {
  progress: 64,
  settings: {
    project: "mcp-projector",
    region: "us-east-1",
    notes: "Declarative ViewSpec compiled onto Projector's HTML kit and ~3 KB morph runtime.",
    autoSync: true,
    strictMode: false,
  },
  items: [
    { id: 1, name: "Sync vector index", env: "prod", status: "ok", progress: 100 },
    { id: 2, name: "Rebuild embeddings", env: "prod", status: "info", progress: 68 },
    { id: 3, name: "Prune expired sessions", env: "staging", status: "warn", progress: 42 },
    { id: 4, name: "Replay dead-letter queue", env: "staging", status: "bad", progress: 15 },
    { id: 5, name: "Compact WAL segments", env: "dev", status: "ok", progress: 100 },
    { id: 6, name: "Snapshot D1 replica", env: "prod", status: "info", progress: 84 },
  ],
};

export const store = {
  get: () => state,
  addItem: (name: string, env: Item["env"], status: Item["status"]): Item => {
    const item: Item = { id: nextId++, name, env, status, progress: status === "ok" ? 100 : 25 };
    state.items.unshift(item);
    return item;
  },
  deleteItem: (id: number) => {
    state.items = state.items.filter((it) => it.id !== id);
  },
  clearDone: () => {
    state.items = state.items.filter((it) => it.progress < 100);
  },
  bumpProgress: (delta?: number, reset?: boolean) => {
    state.progress = reset ? 0 : Math.min(100, state.progress + (delta ?? 10));
    return state.progress;
  },
  saveSettings: (next: Settings) => {
    state.settings = next;
  },
};
