# SumNote – Premium Mobile Cash Denomination Calculator

**SumNote** is a modern, mobile-first cash denomination calculator and financial utility engineered for businesses, cashiers, accountants, and individuals. Built with a human-designed, distraction-free aesthetic, SumNote provides instant, accurate cash tallying, high-resolution receipt image generation, offline local persistence, and native Android packaging.

---

## 📸 Key Features

### 1. 3-Column Cash Denomination Calculator
- Strict **three-column layout**: **Denomination** | **Quantity** | **Amount**.
- Visual hierarchy with subtle dividers and prominent denomination values.
- Real-time instant amount calculation: `Amount = Denomination × Quantity`.
- Prominent **Grand Total** and **Total Notes** bottom section with amount in words (Indian / International numbering system: e.g., *"Fourteen Thousand Four Hundred Rupees Only"*).
- Fast, one-handed mobile entry: Compact numeric input with Android numeric keyboard support, empty-as-zero handling, and precision `+` / `-` micro-steppers.

### 2. Dynamic Denomination Customization
- **Edit Mode**: Toggle with a single tap to display deletion controls (−) for any row.
- **Add Custom Denomination**: Add any custom note value (e.g. ₹5000, ₹10000, ₹50, etc.).
- **Validation**: Automatic duplicate prevention and positive number enforcement.
- **Restore Defaults**: One-click reset to standard Indian currency denominations (₹2000, ₹500, ₹200, ₹100, ₹50, ₹20, ₹10, ₹5, ₹2, ₹1).
- Existing quantities are preserved without recalculation loss.

### 3. Share Calculations – Text & High-Resolution Image
- **Share as Text**: Neatly formatted calculation summary ready for WhatsApp, Telegram, SMS, or Email:
  ```text
  SUMNOTE – CASH SUMMARY
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Date: 08 Nov 2026 at 12:00 PM
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ₹500 × 10 = ₹5,000
  ₹200 × 5 = ₹1,000
  ₹100 × 20 = ₹2,000

  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Total Notes: 35
  GRAND TOTAL: ₹8,000
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  In Words: Eight Thousand Rupees Only
  ```
- **Share as Image**: Dynamically generates a crisp, high-DPI (2x retina) branded voucher card using HTML5 Canvas. Perfect for WhatsApp receipts with sharp typography, clear borders, and highlighted totals.
- **Copy Text**: Instant one-click copy to clipboard with toast notification.
- **Download Image**: Save receipt voucher PNG directly to gallery/downloads.

### 4. Financial Notes Notebook
- Record daily closing tallies, cashier shift handovers, and cash deposit slips.
- Attach current cash calculation snapshots directly into a note.
- Full local persistence across sessions.

### 5. Standalone Standard Calculator
- Integrated financial calculator with Addition, Subtraction, Multiplication, Division, Percentage, Decimal, Negate (±), Backspace, and Clear.
- Styled consistently with SumNote's typography and color system.

### 6. Share SumNote App (Native APK Sharing)
- Directly share the installed `.apk` file with friends via WhatsApp, Telegram, Bluetooth, Quick Share, or Gmail.
- Implemented natively via `ApkSharePlugin.java`, `PackageManager`, and `FileProvider` with MIME type `application/vnd.android.package-archive`.
- Provides a clean fallback to download the universal APK directly or share the GitHub Releases link.

### 7. Design System & Theme
- **Color Palette**:
  - Deep Navy: `#172033`
  - Teal: `#087F8C`
  - Soft Mint: `#DDF5ED`
  - Warm White: `#FAFAF7`
  - Light Gray: `#E8EAED`
  - Dark Text: `#202631`
  - Positive Green: `#16865C`
  - Action Red: `#D94848`
  - Amber Highlight: `#F2B544`
- Light Mode and Dark Mode support.
- 100% responsive for 360px, 375px, 390px, 412px, and 430px mobile viewports.
- No bulky pill-shaped buttons, no oversized rounded cards, no cartoon styling.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Native Wrapper**: Capacitor 6 (`@capacitor/android`, `@capacitor/share`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/app`, `@capacitor/keyboard`)
- **Rendering**: HTML5 Canvas 2D Retina Graphics
- **Data Persistence**: Offline LocalStorage
- **CI/CD**: GitHub Actions automated Android APK build & release pipeline

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or newer)
- [Java JDK 17](https://adoptium.net/) (for Android APK build)
- [Android Studio / Android SDK](https://developer.android.com/studio) (for local APK generation)

### Installation
```bash
git clone https://github.com/your-username/sumnote.git
cd sumnote
npm install
```

### Run Locally (Web)
```bash
npm run dev
```
Open `http://localhost:3000` in your mobile or desktop browser.

### Build Web Production Bundle
```bash
npm run build
```

---

## 📱 Building the Android APK

### Step 1: Sync Web Assets with Capacitor
```bash
npm run build
npx cap sync android
```

### Step 2: Build Debug APK via Gradle
```bash
cd android
# On Linux / macOS:
./gradlew assembleDebug

# On Windows:
gradlew.bat assembleDebug
```
The compiled APK will be generated at:
`android/app/build/outputs/apk/debug/app-debug.apk`

### Step 3: Run directly on Connected Android Device or Emulator
```bash
npx cap run android
```
Or open the `android` folder in Android Studio:
```bash
npx cap open android
```

---

## 🤖 Automated GitHub Actions APK Build

This repository includes a preconfigured GitHub Actions workflow (`.github/workflows/build-apk.yml`).

When you push code or open a pull request:
1. GitHub Actions installs dependencies and builds the web app.
2. Syncs Capacitor with the Android project.
3. Compiles the Android APK (`./gradlew assembleDebug`).
4. Uploads `SumNote-debug.apk` as a downloadable artifact in the **Actions** tab.
5. On Git tags (`v1.0.0`), automatically creates a GitHub Release with the APK attached!

---

## 🔒 Privacy & Permissions

- **100% Offline**: SumNote performs all calculations and data storage locally on your device.
- **Zero Tracking**: No external analytics, tracking cookies, or network dependencies.
- **Minimal Permissions**: Standard Android Internet access (for webview runtime) and FileProvider (for sharing receipts).

---

## 📄 License
MIT License. Free to use for personal and commercial financial operations.

