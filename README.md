# AI Companion

An AI companion application with voice interaction capabilities.

## Features

- Voice input using Web Speech API
- AI-powered responses via LLM integration
- Text-to-speech output
- Real-time chat interface
- Fallback text input mode

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

## Project Structure

```
src/
├── assets/          # Static assets
├── services/        # API and external services
│   ├── llm.js           # LLM integration
│   ├── speechRecognition.js  # Voice input
│   └── textToSpeech.js  # Voice output
├── styles/          # Global styles
├── App.jsx          # Main application component
└── main.jsx         # Application entry point
```

## Technologies

- React 19
- Vite
- Web Speech API
- Sarvamai API

## License

MIT License - see [LICENSE](LICENSE) for details.
