# 📊 Slido Polling Next.js

A modern real-time interactive polling system for presentations built with **Next.js 15, TypeScript, and Socket.IO**. Create engaging presentations with automatic poll activation, mobile voting via QR codes, and live results visualization.

## ✨ Features

- **🚀 Auto-Activation**: Polls start/stop automatically when navigating slides
- **📱 Mobile-First Voting**: QR codes with ngrok URLs for instant audience participation  
- **🆔 Custom Poll IDs**: Use meaningful identifiers instead of numeric indices
- **📝 YAML-Driven**: Define polls directly in Markdown frontmatter
- **📊 Live Results**: Real-time charts and vote counting via Socket.IO
- **🎯 Modern Stack**: Next.js 15 with App Router, TailwindCSS v4, TypeScript
- **🌐 Public Access**: Automatic ngrok tunneling for remote audiences
- **⚡ Real-time Updates**: WebSocket communication for instant feedback

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- pnpm (recommended package manager)
- ngrok account and auth token (for mobile access)

### Installation

```bash
# Clone or create the project
cd slido-polling-nextjs

# Install dependencies
pnpm install

# Copy environment file and configure
cp .env.example .env
# Edit .env and add your NGROK_AUTHTOKEN

# Start development server
pnpm dev
```

### Access Points

- **Voting Interface**: http://localhost:3000
- **Presenter View**: http://localhost:3000/presenter  
- **Admin Panel**: http://localhost:3000/admin

## 📝 Creating Presentations

Create Markdown files in the `polls/` directory with YAML frontmatter:

```markdown
---
title: "Welcome Slide"
type: "intro"
---

# 🎉 My Interactive Presentation

Welcome everyone!

---
title: "Favorite Language Poll"
type: "poll"
poll:
  id: "favorite-language"
  question: "What's your favorite programming language?"
  options:
    - "JavaScript"
    - "Python" 
    - "TypeScript"
    - "Go"
---

# {{AUTO_POLL_QR}}

---
title: "Language Results"
type: "results"
resultsFor: "favorite-language"
---

# 📊 Results

Poll results will appear here automatically!
```

## 🎮 Usage

### 1. Load Presentation
1. Open **Presenter View** (`/presenter`)
2. Select presentation from dropdown
3. Click "Load Presentation"

### 2. Navigate & Present
- Use **Previous/Next** buttons to navigate
- **Polls start automatically** on poll slides
- **QR codes generate** with ngrok URLs
- **Results update in real-time**

### 3. Audience Voting
- Scan QR code or visit voting URL
- **Mobile-optimized** interface
- **Real-time vote counting**
- Works on any device with internet

## 🛠️ Development

```bash
# Development with Turbopack (recommended)
pnpm dev

# Development with ngrok enabled
pnpm dev:ngrok

# Type checking
pnpm type-check

# Linting
pnpm lint

# Production build
pnpm build
pnpm start
```

## 🏗️ Architecture

### Tech Stack
- **Next.js 15** - App Router with React Server Components
- **Socket.IO** - Real-time WebSocket communication
- **TailwindCSS v4** - Modern utility-first styling
- **TypeScript** - Type-safe development
- **Marp Core** - Markdown presentation processing
- **ngrok** - Public access tunneling

### Key Components
- **`PollInterface`** - Mobile-first voting interface
- **`PresenterView`** - Presentation controls and monitoring
- **Socket.IO Server** - Real-time event handling (`/api/socket`)
- **Presentation Service** - YAML parsing and slide management
- **QR Service** - Dynamic QR code generation

### Real-time Events
- `poll-started` - New poll activation
- `vote-update` - Real-time vote counting
- `poll-stopped` - Poll deactivation  
- `slide-changed` - Presentation navigation

## 📁 Project Structure

```
slido-polling-nextjs/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── page.tsx           # Voting interface (/)
│   │   ├── presenter/page.tsx # Presenter view
│   │   └── admin/page.tsx     # Admin panel
│   ├── pages/api/             # API routes
│   │   ├── socket.ts          # Socket.IO server
│   │   ├── poll/              # Poll management
│   │   ├── presentation/      # Presentation APIs
│   │   └── qr/               # QR code generation
│   ├── components/            # React components
│   ├── hooks/                 # Custom React hooks
│   └── lib/                   # Services & utilities
├── polls/                     # Markdown presentations
└── package.json
```

## 🌐 Environment Variables

```bash
# Required for mobile access
NGROK_AUTHTOKEN=your_ngrok_token

# Optional
PORT=3000
NODE_ENV=development
NGROK_REGION=us
```

## 🔧 API Endpoints

### Presentation Management
- `GET /api/presentation/load/[filename]` - Load presentation
- `POST /api/presentation/navigate/[direction]` - Navigate slides

### Polling
- `POST /api/vote/[pollId]/[optionId]` - Submit vote
- `GET /api/qr/[pollId]` - Generate QR code
- `POST /api/poll` - Create manual poll

### Real-time WebSocket
- `GET /api/socket` - Socket.IO endpoint

## 🚨 Troubleshooting

### ngrok Issues
- Ensure you have a valid ngrok auth token
- Check firewall settings
- Verify port 3000 is available

### WebSocket Connection Issues
- Disable React Strict Mode (already configured)
- Check browser developer tools for connection errors
- Ensure `/api/socket` endpoint is accessible

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- **Next.js** for the amazing full-stack framework
- **Socket.IO** for real-time communication
- **Marp** for beautiful slide presentations  
- **ngrok** for public tunneling

---

**Happy Presenting! 🎉**

For support, please open an issue on GitHub.