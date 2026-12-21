# A host for several servers

`defineHost` serves the views of several MCP servers at one origin, from one link and one cookie. The host has no MCP server of its own. It is an aggregation of self-rendering parts: each server renders its own view, as it does in [web mode](web-mode.md), and the host adds only a nav strip, a home page and a label.

Use it when a person should see several services in one place. For one server, `defineUi` or `defineSpecUi` already serve the page: you don't need a host.

## Define the host

```ts
import { defineHost } from "mcp-projector";

const host = defineHost({
  name: "glass",                         // part of the cookie's name, and of what links are sealed to
  title: "Glass",                        // shown in the nav and page titles
  origin: "https://glass.example.com",   // https, no path (http only on localhost)
  secret: env.HOST_SECRET,               // 32+ random characters: openssl rand -base64 32
  claim: (id, exp) => markUsed(id, exp), // true the first time only; needed on serverless or several instances
  targets: [
    { name: "work", title: "Work", mcp: "https://work.example.com/mcp" },
    { name: "notes", title: "Notes", mcp: (req) => env.NOTES.fetch(req) },
  ],
});

export default { fetch: async (req) => (await host.fetch(req)) ?? new Response(null, { status: 404 }) };
// Node: http.createServer((req, res) => host.node(req, res))
```

- Each target is a server that already has a projector UI attached (`ui.attach`), so it has the `p_sync` tool. Its `mcp` is its stateless MCP endpoint, as `web.mcp` is: a URL, or a function that handles a `Request` (a service binding on Workers). A function gets the request as POSTed to `<origin>/mcp`; rewrite the URL in it if the target checks it.
- A target's `name` is its path: `work` is served at `/work/`. Names are letters, digits, `-` and `_`, and not `a` or `l`, which the host uses itself.
- `base` (default `""`, the whole origin), `linkTtl`, `sessionTtl` and `claim` work as in web mode. The host only runs on a set `origin`: it never starts a listener.
- The host runs on Workers and other fetch runtimes: Web Crypto only, and it keeps nothing between requests except, without `claim`, which links were used.
- Targets can turn their own web mode off (`web: false`) when people only reach them through the host.

## What a person sees

- `/` is the home page: one view from each target, stacked, each with a link to its page. The host asks each target's `p_sync` for `params: { view: "summary" }`. A `defineSpecUi` spec with a `summary` body shows that; a UI without one shows its full view. A `defineUi` view can read `params.view` itself. The home page is not live and its buttons do nothing: it is a place to look, and each target's page is where the view updates and acts.
- `/<target>/` is that target's view, live, exactly as its own web mode would serve it.
- Every page has the nav strip, with the label the link carried on the right.
- A target that fails leaves "Not available right now." in its place on the home page. When every target refuses the token, the person is told to ask for a new link.

## Make a link

A link carries a bearer token, when it ends, and an optional short label. The host shows the label, HTML-escaped, on the Continue page and on every page after it: for example who the person is a guest of.

In the host's own process:

```ts
const url = await host.link({ token, expiresAt, label: "User, guest of agent-7" });
```

In another program that holds the same secret (an identity service, say), with no host object:

```ts
import { mintHostLink } from "mcp-projector";

const url = await mintHostLink(
  { name: "glass", origin: "https://glass.example.com", secret: env.HOST_SECRET },
  { token, expiresAt, label: "User, guest of agent-7" },
);
```

- `name`, `origin`, `secret` and `base` must equal the host's, or the host answers that the link has expired.
- `token` is sent as `Authorization: Bearer` to **every** target, so it must be one all of them accept, and only list targets that may see it.
- `expiresAt` is in seconds since 1970, as in MCP `authInfo`. The link and the cookie end no later. `linkTtl` (seconds, default 120) is how long the link can be redeemed.
- The link works once: the host's `claim` refuses the second use, wherever the link was made. `mintHostLink` uses Web Crypto only.
- Whoever holds the secret can make links, and can read the token in a logged link. Keep it as safe as the tokens.

## What the host does not do

- It renders no view and reads no tool result. It forwards each `tools/call` to the target in the path, with the token from the cookie, and passes the answer back.
- It has no sign-in and keeps no identity. Each target's own auth checks every request, so access ends when the token's does.
- It adds no tool to any server. A browser can't get a new link: targets refuse to mint one for a request that comes from a page.
