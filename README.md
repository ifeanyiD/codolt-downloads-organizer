# CODOLT Downloads Organizer

A Windows desktop application built with JavaScript, Node.js and Electron.js for monitoring folders and automatically organizing downloaded files.

## Overview

CODOLT Downloads Organizer was developed to simplify file management by monitoring a selected folder, detecting newly created files and categorizing them into appropriate folders.

The project started as a Node.js filesystem automation script and evolved into a standalone desktop application using Electron.js.
## Application Preview

![CODOLT Downloads Organizer Dashboard](assets/codolt-img.png)
## Features

- **Folder Monitoring:** Monitor a user-selected directory for newly created files.
- **Automatic Organization:** Move completed files into their respective category folders.
- **File Categorization:** Organize files into PDFs, Images, Videos, Audio, Documents, Archives and Others.
- **Download Completion Detection:** Use file-size stability checks to help determine when files are ready for processing.
- **Duplicate Protection:** Avoid overwriting existing files when organizing downloads.
- **Activity History:** Save file-processing records locally between application sessions.
- **Desktop Interface:** Manage monitoring and file organization through a graphical interface.
- **Windows Installer:** Install and launch the application as a desktop program.

## Technologies Used

- JavaScript
- Node.js
- Electron.js
- HTML5
- CSS3
- Node.js File System API
- Electron IPC
- JSON-based local storage
- Electron Builder

## Project Structure

```text
downloads-organizer/
├── src/
│   ├── main.js
│   ├── preload.js
│   ├── organizer.js
│   ├── history.js
│   └── renderer/
│       ├── app.js
│       ├── index.html
│       └── style.css
├── assets/
├── package.json
├── package-lock.json
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Windows operating system

### Installation

Clone the repository:

```bash
git clone https://github.com/ifeanyiD/codolt-downloads-organizer.git
```

Navigate into the project:

```bash
cd codolt-downloads-organizer
```

Install dependencies:

```bash
npm install
```

Start the application:

```bash
npm start
```

## Building the Windows Installer

To package the application into a Windows installer, run:

```bash
npm run dist
```

The generated installer will be available in the `release` directory.

## How It Works

1. Select a folder to monitor.
2. Enable automatic organization if desired.
3. Start folder monitoring.
4. The application detects newly created files.
5. It checks file-size stability before processing.
6. Files are categorized according to their extensions.
7. When automatic organization is enabled, files are moved into their respective category folders.
8. Processing activity is saved locally.

**Note:** File-size stability is a heuristic for download completion, not a guarantee. Test with different download conditions before relying on automatic organization.

## Security and Architecture

The application uses Electron's process separation:

- **Main Process:** Handles application windows, filesystem operations and folder monitoring.
- **Preload Script:** Exposes a limited application API through `contextBridge`.
- **Renderer Process:** Handles the user interface and user interactions.

Context isolation is enabled and Node.js integration is disabled in the renderer.

## Author

**Ifeanyi David**

Software Engineer | JavaScript & Node.js Developer

- GitHub: [@ifeanyiD](https://github.com/ifeanyiD)
- Portfolio: [CODOLT](https://codolt.netlify.app)

## License

ISC
