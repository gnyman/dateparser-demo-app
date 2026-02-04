# Date Parser Demo App

A web-based demonstration of Python's `dateparser` library running entirely in the browser using Pyodide (Python WebAssembly).

## Features

- 🌍 Parse dates in 80+ languages and locales
- 🔧 Advanced parsing options (timezone, date order, strict mode)
- 📊 Multiple output formats (human-readable, ISO, Unix timestamp)
- 💾 Persistent settings using localStorage
- 🚀 100% client-side - no backend required

## Live Demo

Visit the live demo at: `https://gnyman.github.io/dateparser-demo-app/`

## Development

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js

### Setup

```bash
# Install dependencies
bun install

# Start development server
bun run dev

# Build for production
bun run build

# Preview production build
bun run preview
```

## Deployment

This is a static site that can be deployed to any static hosting platform:

- **GitHub Pages**: Automatically deployed via GitHub Actions on push to `main`
- **Vercel/Netlify**: Connect your repository and deploy
- **Any static host**: Build with `bun run build` and serve the `dist/` folder

### GitHub Pages Setup

The repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that automatically builds and deploys to GitHub Pages when you push to the `main` branch.

To enable GitHub Pages:
1. Go to your repository Settings → Pages
2. Under "Build and deployment", set Source to "GitHub Actions"
3. Push to `main` branch - the site will be automatically deployed

## Architecture

- **Frontend**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI (via shadcn/ui)
- **Python Runtime**: Pyodide (WebAssembly)
- **Date Parsing**: Python `dateparser` library

## License

MIT
