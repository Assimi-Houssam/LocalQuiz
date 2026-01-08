# LocalQuiz | Secure Offline Examination System

**LocalQuiz** is a specialized offline server solution designed to host and manage examinations in environments with limited or no internet connectivity. By creating a localized "Intranet" via a hotspot, it ensures a secure, fast, and error-free testing environment.

## The Problem & Solution
Traditional online testing fails in areas with poor connectivity. Manual paper testing is slow and prone to human error during grading.
**LocalQuiz**bridges this gap by: Serving the quiz over a local hotspot, nsuring each tester is authenticated via a unique ID within the secure internal network.Automating the grading process locally to provide immediate results. then the app  synchronizes all local data with a central web data center for high-level analytics.

## Tech Stack
  - Core : Electron.js
  - Frontend :  React
  - backend : electron.js built in node.js
  - 
## How It Works
  The admin launches the Electron app and starts the local server. -> The host machine creates/joins a local network. Testers connect their devices to this specific network. -> Testers access the quiz via a local IP address using their unique ID. -> Results are calculated instantly.

Since the server is physical meters away, there is no "lag" during the exam. Automatic grading removes the need for manual correction. Users are tracked by unique IDs to prevent duplicate entries.

_Developed for efficiency and reliability._



### increase maximum hotspot number 
```
  windows Registry Editor Version 5.00  [HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\icssvc\Settings]  "WifiMaxPeers"=dword:00000020 
```
remove qr-scanner before 
