# Achtung

A chat room that looks perfectly normal. A counter ticks up with every message,
and on the eighth, something goes off for the next eight. Then it's back to normal
and the count starts again.

It's a from-scratch rebuild of [acht](https://github.com/jamie-lynch/acht).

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

Create a file in `server/effects/` and add it to the list in `index.ts`. An effect can
`refuse` a message, `change` it (its text, who hears it, its time, how long it lasts),
send a `followup`, or bring a `visitor`. If it's something you see rather than something
that happens to the message, style it in `web/src/effects.css` using its id.

## Work on it

Needs Node 24. There's no build step for the server: Node runs the TypeScript directly.

```sh
npm install
npm run dev:server   # http://localhost:8080
npm run dev:web      # in another terminal, then open the address it prints
```

`npm run check` typechecks, `npm test` runs the unit tests, and `npm run e2e` has three
browsers chat until every surprise has gone off.

- `shared/` is what the browser and server say to each other
- `server/` is Fastify, WebSockets and SQLite (`room.ts` is the interesting bit)
- `web/` is React
