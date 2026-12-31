# Achtung

A chat room that looks perfectly normal. A counter ticks up with every message,
and on the eighth, something goes off for the next eight. Then it's back to normal
and the count starts again.

**Try it: [acht.jamielynch.co.uk](https://acht.jamielynch.co.uk)**

![The gravity surprise: chat messages have come loose and piled up at the bottom of the room](docs/screenshot.png)

It's a from-scratch rebuild of [acht](https://github.com/jamie-lynch/acht), made for fun.

There are two versions here:

- **[The demo](https://acht.jamielynch.co.uk)** is one room with a scripted cast. It runs entirely in your browser:
  there's no server, and nothing you type goes anywhere.
- **The full app** is a live chat for real people, which you run yourself.

> [!WARNING]
> The full app is for you and people you know. It has no logins, moderation or protection
> against abuse, and it keeps every message, so don't put it on the open internet as it is.

## Run it

```sh
docker compose up --build
```

Open <http://localhost:8080> in a couple of browsers (or one normal and one private
window, so you're two people). Messages are kept in a Docker volume;
`docker compose down -v` throws them away.

To pick the surprises yourself, list them in the order you want:

```sh
ACHTUNG_EFFECTS=gravity,rainbow docker compose up --build
```

In a Claude Code cloud session, add the proxy settings:

```sh
docker compose -f compose.yaml -f compose.cloud.yaml up --build
```

## The surprises

| Id | What happens |
| --- | --- |
| `upside-down` | Every message is the wrong way up |
| `vowel-thief` | New messages lose their vowels |
| `echo` | Old messages come back as if just sent |
| `whisper` | Each message reaches one random person |
| `vanish` | New messages disappear after eight seconds |
| `gravity` | Messages come loose and pile up |
| `eight-words` | Only messages of exactly eight words get through |
| `time-slip` | Messages arrive from other centuries |
| `guest` | Mr Acht joins |
| `rainbow` | Messages cycle through the rainbow |

Each room deals them like cards, so you see all ten before one comes round again.

### Adding one

Create a file in `room/effects/` and add it to the list in `index.ts`. An effect can
`refuse` a message, `change` it (its text, who hears it, its time, how long it lasts),
send a `followup`, or bring a `visitor`. If it's something you see rather than something
that happens to the message, style it in `web/src/effects.css` using its id.
Then give the demo's cast something to say about it in `demo/lines.ts`.

## Work on it

Needs Node 24. There's no build step for the server: Node runs the TypeScript directly.

```sh
npm install
npm run dev:server   # http://localhost:8080
npm run dev:web      # in another terminal, then open the address it prints
npm run dev:demo     # or just the demo, which needs no server
```

`npm run check` typechecks, `npm test` runs the unit tests, and `npm run e2e` has three
browsers chat until every surprise has gone off, then does the same with the demo.

- `shared/` is what the browser and server say to each other
- `room/` is the counter, the rules and the surprises. It runs in Node and in browsers
- `server/` puts rooms online with Fastify, WebSockets and SQLite
- `web/` is the page, in React
- `demo/` runs a room in the page itself, with the cast

Pushing to `main` puts the demo on GitHub Pages.

## Licence

[MIT](LICENSE)
