# DavidIA - Soccer Team Availability Manager ⚽

## Setup Instructions

### Prerequisites
- **Node.js** (v14 or higher) - [Download here](https://nodejs.org)
- **npm** (comes with Node.js) or **yarn**
- **Git** (to clone the repository)
- An **Expo Go** app on your phone (optional, for testing on mobile device)

### Step 1: Clone the Repository

```bash
git clone https://github.com/TK-Tony/davidIA.git
cd davidIA
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install all required packages including React Native, Expo, Firebase, and other dependencies listed in `package.json`.

### Step 3: Verify Installation

Check that dependencies installed correctly:
```bash
npm list react-native react expo firebase
```

You should see version information for each package.

### Step 4: Start the Development Server

```bash
npm start
```

You'll see output with a QR code and options:
- Press `w` for **Web** (recommended for testing desktop)
- Press `a` for **Android** (requires Android emulator)
- Press `i` for **iOS** (Mac only, requires iOS simulator)

### Step 5: Test the App

The app will open in your selected platform. You should see a **Login Screen**.

## Testing with Sample Accounts

The app comes with two pre-made test accounts:

### Player Account:
- **Email**: `example@gmail.com`
- **Password**: `12341234`

### Coach Account:
- **Email**: `coachexample@gmail.com`
- **Password**: `12341234`

### Emulator Not Starting
- For Android: Make sure Android emulator is running before pressing `a`
- For iOS: Make sure you're on a Mac and have Xcode installed
- For Web: Just press `w` - web version always works

### Dependencies Not Installing
```bash
rm -rf node_modules package-lock.json
npm install
```

