type Note = { id: number; title: string; body: string; pinned: boolean };

export const userOf = (ctx: any) => String(ctx?.http?.authInfo?.extra?.sub ?? "local");
const all = new Map<string, Note[]>();
const of = (user: string) => all.get(user) ?? (all.set(user, []), all.get(user)!);

export const store = {
  list: (user: string) => of(user),
  add: (user: string, title: string, body = "") => {
    const list = of(user);
    const n: Note = { id: list.length + 1, title, body, pinned: false };
    list.push(n);
    return n;
  },
  pin: (user: string, id: number) => {
    const n = of(user).find((x) => x.id === id);
    if (n) n.pinned = !n.pinned;
    return n;
  },
};
