# Wippie Chat

A production-quality messaging web application built with **HTML5**, **CSS3**, and **Vanilla JavaScript**. No frameworks, no backend — everything runs in the browser with **Local Storage** persistence.

![Wippie Chat](assets/images/placeholder.svg)

## Features

- **Authentication** — Sign up, login, remember me, profile creation
- **Dashboard** — Overview stats and quick actions
- **Contacts** — Add, edit, delete, search, favorite, and block contacts
- **Chats** — Pinned/recent chat list with unread badges
- **Chat Room** — Real-time-style messaging with delivery/read receipts, emoji picker, search, pin messages, save to memories
- **Memories** — Save, pin, favorite, search, and delete saved messages
- **Mini Games** — Tic Tac Toe, Rock Paper Scissors, Memory Card matching (with score tracking)
- **Buddy AI** — Floating AI assistant on every page + dedicated AI page
- **Profile** — View and edit profile with avatar upload
- **Settings** — Light/Dark/System themes, notifications, privacy, logout
- **Blocked Users** — View and unblock contacts

## Tech Stack

| Technology | Usage |
|---|---|
| HTML5 | Semantic markup, separate pages per feature |
| CSS3 | Glassmorphism design, responsive layout, CSS variables |
| Vanilla JavaScript | Modular scripts, Local Storage API |
| Poppins | Google Fonts typography |
| Lucide Icons | Icon system (CDN) |

## Project Structure

```
Chat-App/
├── index.html              # Landing page
├── login.html              # Login
├── signup.html             # Sign up
├── create-profile.html     # First-time profile setup
├── dashboard.html          # Main dashboard
├── contacts.html           # Contact management
├── chats.html              # Chat list
├── chat-room.html          # Individual chat
├── memories.html           # Saved messages
├── games.html              # Mini games
├── ai-assistant.html       # Buddy AI page
├── profile.html            # User profile
├── edit-profile.html       # Edit profile
├── settings.html           # App settings
├── blocked-users.html      # Blocked contacts
├── css/                    # Stylesheets (no inline CSS)
├── js/                     # JavaScript modules (no inline JS)
├── assets/                 # Images, avatars, icons, sounds
└── README.md
```

## Getting Started

### Option 1: Open directly
1. Extract the ZIP file
2. Open `index.html` in a modern browser (Chrome, Firefox, Edge, Safari)

### Option 2: Local server (recommended)
```bash
# Using Python
cd Chat-App
python -m http.server 8080

# Using Node.js (npx)
npx serve .
```
Then visit `http://localhost:8080`

## Usage Guide

1. **Sign Up** — Create an account with username, email, and password
2. **Login** — Sign in (enable "Remember Me" for auto-login)
3. **Create Profile** — Set username, phone, avatar, and bio
4. **Add Contacts** — Go to Contacts and add friends
5. **Start Chatting** — Click a contact or open Chats
6. **Save Memories** — Use the bookmark icon on messages in chat room
7. **Play Games** — Visit Mini Games from the sidebar
8. **Ask Buddy AI** — Click the floating bot button (bottom-right)

## Local Storage Keys

| Key | Data |
|---|---|
| `wippie_users` | Registered user accounts |
| `wippie_session` | Current login session |
| `wippie_remember` | Remember me credentials |
| `wippie_contacts` | User contacts |
| `wippie_chats` | Chat metadata |
| `wippie_messages` | Chat messages |
| `wippie_memories` | Saved memories |
| `wippie_blocked` | Blocked contact IDs |
| `wippie_settings` | User preferences |
| `wippie_game_scores` | Game win counts |

## Design

- **Style**: Modern messaging app inspired by WhatsApp, Telegram, and Discord
- **UI**: Glassmorphism, soft shadows, rounded corners, smooth animations
- **Themes**: Light, Dark, and System (auto-detect)
- **Responsive**: Mobile, tablet, and desktop layouts

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Notes

- Social login buttons (Google, Apple, Microsoft) are UI demos only
- Attachment upload in chat is a demo placeholder
- AI responses are rule-based (no external API required)
- All data is stored locally in the browser — clearing site data will reset the app

## License

This project is provided for educational and demonstration purposes.

---

Built with care for Wippie CCA
