# Date Parser Demo

Web-based demonstration of Python's `dateparser` library running in the browser via Pyodide.

## Features

- Parse dates in 80+ languages and locales
- Advanced parsing options (timezone, date order, strict mode)
- Multiple output formats (ISO, Unix timestamp, human-readable)
- Client-side only, no backend required
- Settings persist via localStorage

## Demo

https://gnyman.github.io/dateparser-demo-app/

## Development

```bash
# Install (with 2-day minimum release age for security)
bun install --minimum-release-age 172800

# Dev server
bun run dev

# Build
bun run build
```

## Deployment

Static site compatible with GitHub Pages, Vercel, Netlify, or any static host.

For GitHub Pages: Push to `main` branch. The GitHub Actions workflow deploys automatically.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Radix UI components
- Pyodide (Python WebAssembly)
- Python dateparser library

## License

MIT
