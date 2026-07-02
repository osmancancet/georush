Act as an expert Senior Mobile Game Engineer specializing in React Native, Expo, and TypeScript. 

Your task is to build a hyper-casual mobile game named "GeoRush". It must be a complete, bug-free, and production-ready Expo project. 

# 1. Core Gameplay Mechanics (Infinite Runner)
- A square player character sits on the left side of the screen.
- The ground is a simple straight line.
- Geometric obstacles (triangles, rectangles) continuously spawn from the right side and move left towards the player.
- Tapping the screen makes the player jump to avoid obstacles.
- The game speeds up gradually as the score increases.
- Collision detection between the player and obstacles triggers a "Game Over" state.

# 2. Tech Stack & Architecture
- Framework: React Native with Expo (Managed Workflow).
- Language: Strict TypeScript.
- Animation/Physics: Use `react-native-reanimated` for smooth 60FPS obstacle movement and jump physics. Do not use heavy physics engines.
- State Management: Use `zustand` to manage `score`, `highScore` (persist to AsyncStorage), and `gameState` (menu, playing, gameover).

# 3. UI/UX & Design System
- Aesthetic: Ultra-minimalist, clean, and geometric. No complex textures.
- Theme: Deep dark background (`#121212`) with bright, neon geometric accents (e.g., Neon Green player, Neon Red obstacles).
- Layout: Ample whitespace, large bold typography for the score, and strict adherence to a clean, modern aesthetic.

# 4. Monetization (Strict AdMob Rules)
- Implement `react-native-google-mobile-ads` using Google Test IDs.
- Create an `AdManager` utility.
- Banner Ad: Place firmly at the bottom of the "Main Menu" and "Game Over" screens. NEVER show banners during active gameplay.
- Interstitial Ad: Trigger when the player hits "Game Over" and tries to restart, but enforce a 90-second cooldown so they aren't spammed.

# Execution
Think step-by-step. First, outline your file structure. Then, provide the complete code for the main game loop, the Zustand store, and the UI components. Ensure the code is modular and easy to extend for our next games.