# Thimar V1 — Code Overview

A file-by-file breakdown of every source file in the project: what it is, what it does, and how it connects to the rest of the app.

---

## Entry Point

### `MainActivity.kt`
The single Activity that hosts the entire app. Does three things:
1. Calls `enableEdgeToEdge()` and sets the Compose content.
2. Owns the top-level navigation state (`AppPhase`) — Onboarding → Login → Plant Selection → App.
3. Contains `AppShell`, `BottomTabBar`, and `TabButton` composables that render the bottom navigation bar and switch between the five main tabs (Home, Analyzer, Thresholds, Sensors, Chat).

---

## Data Layer — `app/src/main/java/com/example/thimarv1/data/`

### `AppData.kt`
A static object that holds all hardcoded/demo data used across the app. Contains:
- **Enums**: `MetricStatus` (GREEN/AMBER/RED/BLUE), `AppPhase` (navigation stages), `AppTab` (tab identifiers).
- **Data classes**: `PlantThreshold`, `ChatMessage`, `SensorReadings`, `EventItem`, `SensorItem`, `Pump`, `Metric`.
- **AppData object**: demo plant thresholds, sensor items, event log entries, initial chat message, greeting text, and user name.

Nothing in here talks to a server — it is purely static reference data.

### `SensorRepository.kt`
Responsible for connecting to Firebase Realtime Database and streaming live sensor values. How it works:
1. Signs in anonymously via Firebase Auth (required by the database security rules).
2. Attaches a `ValueEventListener` to the `sensors` node in the database.
3. Every time the ESP32 writes a new value to Firebase, `onDataChange` fires and emits a fresh `SensorReadings` object through a Kotlin `Flow`.
4. When the app is closed, `awaitClose` removes the listener to avoid leaks.

The Firebase database URL is hardcoded here:
`https://hydroponic-monitor-20c27-default-rtdb.asia-southeast1.firebasedatabase.app`

Expected database structure:
```
sensors/
  temperature   → Double
  ph            → Double
  tds           → Double
  waterPresent  → Boolean
  relay/
    fan         → Boolean
    nutrient1   → Boolean
    nutrient2   → Boolean
    phDown      → Boolean
    water       → Boolean
```

### `SensorViewModel.kt`
A `ViewModel` that collects the `Flow` from `SensorRepository` and exposes the latest reading as a `StateFlow<SensorReadings>`. Screens observe this StateFlow — whenever a new reading arrives from Firebase, the UI recomposes automatically. Keeps the data alive across recompositions.

### `ChatViewModel.kt`
Manages the AI chatbot conversation. Responsibilities:
- Holds the message list (`List<ChatMessage>`) and `isTyping` state, both observed by `ChatScreen`.
- Maintains a full conversation `history` (system + all user/assistant turns) sent to the API on each message so the bot has context.
- `send()` appends the user message, prepends live sensor readings to the prompt when available, calls the Groq API on a background thread, then appends the bot reply.
- `buildPrompt()` formats the sensor context as `[Live readings: pH=... TDS=... Temp=... Water=...]` before the user's message.
- The system prompt restricts the bot strictly to Thimar/hydroponic topics and refuses off-topic questions.

**API**: Groq (`llama-3.1-8b-instant` model) via OkHttp3. Key stored in `local.properties` as `GROQ_API_KEY` and accessed via `BuildConfig`.

---

## UI Layer — `app/src/main/java/com/example/thimarv1/ui/`

### Theme — `ui/theme/`

#### `Color.kt`
Defines the entire dark-mode color palette used throughout the app:
- `BgColor` — main dark background (#0D1117)
- `SurfaceColor` — card/surface background (#161B22)
- `GreenColor` — primary accent, success states (#2ECC71)
- `AmberColor` — warning states (#F39C12)
- `RedColor` — error/alert states (#E74C3C)
- `BlueColor` — info/unknown states (#3498DB)
- `TextColor`, `Text2Color`, `Text3Color` — text hierarchy
- `BorderColor` — card borders
- `DarkLeafGreen` — used for text on green buttons
- Semi-transparent tints (`Green08`, `Green12`, `Blue12`, etc.) for icon backgrounds

#### `Theme.kt`
Configures the Material3 dark theme using the colors from `Color.kt`. Wraps the app in `MaterialTheme`.

#### `Type.kt`
Defines the typography scale (font sizes, weights, letter spacing) for Material3.

---

### Components — `ui/components/AppComponents.kt`
Reusable UI building blocks shared across all screens:
- `AppButton` — primary full-width green button with optional disabled state.
- `AppIconButton` — circular icon button, supports a notification badge dot.
- `AppCard` — base card with dark surface background, border, and optional green top accent line.
- `AppInputField` — styled text input used in the login form.
- `ScreenHeader` — top header with eyebrow text, title, and optional trailing action slot.
- `SectionLabel` — small uppercase section heading used within screens.
- `StatusDot` — small colored dot indicating GREEN/AMBER/RED/BLUE status.
- `Logo` — the Thimar leaf logo composable.
- `PlantIllustration` — decorative plant graphic used on the onboarding screen.
- `statusColor()` / `statusBg()` — helper functions that map a `MetricStatus` to its display color and background tint.

---

### Screens — `ui/screens/`

#### `OnboardingScreen.kt`
Three-slide introduction carousel shown on first launch:
- **Slide 0**: Thimar logo with pulsing ring animation + slogan "Farming for the future."
- **Slide 1**: Feature highlights (real-time monitoring, auto-correction pumps, AI insights).
- **Slide 2**: Call-to-action with plant illustration and "Let's get started" button.
Includes dot navigation, a Skip button on slides 0–1, and a Next arrow. Navigates to Login on completion.

#### `LoginScreen.kt`
Email and password login form. Contains:
- Brand section at the top (logo + app name).
- Input fields for email and password (with show/hide toggle).
- "Forgot password?" link.
- Demo credentials hint box (`demo@thimar.app` / `ThimarDemo2024`).
- Navigates to Plant Selection on successful login (currently no real auth check — any input proceeds).

#### `PlantSelectionScreen.kt`
Shown after login. Lets the user pick which plant they are growing (Thai Chili, Lettuce, Basil, Tomato) from a 2×2 grid. Each card shows the plant's emoji, name, and target pH/TDS ranges. On tapping Continue, a full-screen animated overlay appears with a bouncing green checkmark and "Plant saved!" for 1.8 seconds before advancing to the main app.

#### `DashboardScreen.kt`
The main home screen. Displays:
- A greeting header with notification bell (badge appears when alerts exist).
- The selected plant badge.
- Four metric cards: pH Level, TDS/PPM, Temperature, Water Level — each color-coded by status using live Firebase data.
- Dosing Pumps & Fan section: five relay cards (Pump 1–4 and Fan) showing their current state. Currently hardcoded offline (amber "Offline") due to a wiring issue.
- Live status indicator at the bottom ("Live · updates automatically" or "Connecting to sensors…").

#### `AnalyzerScreen.kt`
Event log viewer. Shows a list of system events (pH spikes, TDS drops, water level alerts) with filter chips (All, pH, TDS, Water Level). Each event card shows the event description, cause, action taken, timestamp, and a resolved/unresolved status pill.

#### `ThresholdsScreen.kt`
Displays target threshold ranges for each plant (pH min/max, TDS min/max, EC). Each plant card is expandable and includes a live reading range bar that visually shows where the current reading sits relative to the target band, plus growing tips.

#### `SensorsScreen.kt`
Shows the status of each physical sensor connected to the ESP32:
- pH sensor, TDS sensor, float/water level sensor.
- Each card shows the sensor model, current reading, signal strength bars, last calibration date, and online/offline/needs-calibration status.

#### `ChatScreen.kt`
The AI chatbot interface. Contains:
- A header with the ThimarBot avatar and online status.
- A scrollable list of chat bubbles (bot messages left-aligned, user messages right-aligned), each with a timestamp.
- An animated typing indicator (bouncing dots) while waiting for a response.
- A text input bar with a send button.
Communicates with `ChatViewModel` to send and receive messages.

#### `NotificationsSheet.kt`
A modal bottom sheet that slides up when the notification bell is tapped in the Dashboard header. Calls `buildAlerts()` which compares live sensor readings against the selected plant's thresholds and generates alert items (critical/warning/resolved/offline). Each alert card shows an icon, title, message, and timestamp.

---

## Build Configuration

### `app/build.gradle.kts`
Defines dependencies, SDK versions, and build config. The Groq API key is injected here from `local.properties` into `BuildConfig.GROQ_API_KEY` so it is never hardcoded in source files.

### `local.properties` *(not committed to version control)*
Contains secrets:
```
GROQ_API_KEY=your_key_here
```

### `google-services.json` *(not committed to version control)*
Firebase configuration file — required for Firebase Auth and Realtime Database to work.

---

## Data Flow Summary

```
ESP32 hardware
    │ writes sensor values
    ▼
Firebase Realtime Database (sensors/ node)
    │ streams via ValueEventListener
    ▼
SensorRepository  →  Flow<SensorReadings>
    │ collected by
    ▼
SensorViewModel   →  StateFlow<SensorReadings>
    │ observed by
    ▼
DashboardScreen / ChatScreen / NotificationsSheet
    │ displays live values
    ▼
User
    │ types message
    ▼
ChatViewModel  →  Groq API (with live readings as context)
    │ returns bot reply
    ▼
ChatScreen displays response
```
