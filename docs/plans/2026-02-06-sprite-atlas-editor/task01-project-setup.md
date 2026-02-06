# Task 01: Project Setup

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `webpack.config.js`
- Create: `webview/tsconfig.json`
- Create: `.vscode/launch.json`
- Create: `.vscode/tasks.json`
- Create: `.gitignore`

---

## Step 1: Initialize package.json

Create the extension manifest with all dependencies:

```bash
cat > package.json << 'EOF'
{
  "name": "sprite-atlas-editor",
  "displayName": "Sprite Atlas Editor",
  "description": "Visual editor for MonoGame.Extended sprite atlas files",
  "version": "0.1.0",
  "publisher": "your-publisher-name",
  "engines": {
    "vscode": "^1.74.0"
  },
  "categories": ["Other"],
  "activationEvents": [],
  "main": "./dist/extension.js",
  "contributes": {
    "customEditors": [
      {
        "viewType": "spriteAtlas.atlasEditor",
        "displayName": "Sprite Atlas Editor",
        "selector": [
          { "filenamePattern": "*.atlas.json" }
        ],
        "priority": "default"
      }
    ],
    "commands": [
      {
        "command": "spriteAtlas.createAtlas",
        "title": "Create Sprite Atlas",
        "category": "Sprite Atlas"
      }
    ],
    "menus": {
      "explorer/context": [
        {
          "command": "spriteAtlas.createAtlas",
          "when": "resourceExtname == .png",
          "group": "navigation"
        }
      ]
    },
    "configuration": {
      "title": "Sprite Atlas Editor",
      "properties": {
        "spriteAtlas.gridSize": {
          "type": "number",
          "default": 16,
          "description": "Grid size (in pixels) for the atlas editor"
        },
        "spriteAtlas.showGridByDefault": {
          "type": "boolean",
          "default": true,
          "description": "Show grid overlay by default"
        }
      }
    }
  },
  "scripts": {
    "vscode:prepublish": "npm run compile",
    "compile": "webpack --mode production",
    "watch": "webpack --mode development --watch",
    "test": "jest",
    "lint": "eslint src --ext ts,tsx"
  },
  "devDependencies": {
    "@types/jest": "^29.5.12",
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "@types/vscode": "^1.74.0",
    "@typescript-eslint/eslint-plugin": "^6.19.0",
    "@typescript-eslint/parser": "^6.19.0",
    "css-loader": "^6.9.1",
    "eslint": "^8.56.0",
    "jest": "^29.7.0",
    "mini-css-extract-plugin": "^2.7.7",
    "style-loader": "^3.3.4",
    "ts-jest": "^29.1.2",
    "ts-loader": "^9.5.1",
    "typescript": "^5.3.3",
    "webpack": "^5.89.0",
    "webpack-cli": "^5.1.4"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  }
}
EOF
```

---

## Step 2: Create TypeScript config for extension

```bash
cat > tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2020",
    "lib": ["ES2020"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "sourceMap": true,
    "declaration": true,
    "resolveJsonModule": true,
    "moduleResolution": "node"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "webview"]
}
EOF
```

---

## Step 3: Create TypeScript config for webview

```bash
mkdir -p webview/src
cat > webview/tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "module": "ESNext",
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "outDir": "../dist/webview",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "sourceMap": true,
    "jsx": "react-jsx",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
EOF
```

---

## Step 4: Create webpack config

```bash
cat > webpack.config.js << 'EOF'
const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

/** @type {import('webpack').Configuration[]} */
module.exports = [
  // Extension (Node.js)
  {
    name: 'extension',
    target: 'node',
    mode: 'none',
    entry: './src/extension.ts',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: 'extension.js',
      libraryTarget: 'commonjs2',
    },
    externals: {
      vscode: 'commonjs vscode',
    },
    resolve: {
      extensions: ['.ts', '.js'],
    },
    module: {
      rules: [
        {
          test: /\.ts$/,
          exclude: /node_modules/,
          use: 'ts-loader',
        },
      ],
    },
    devtool: 'nosources-source-map',
  },
  // Webview (Browser)
  {
    name: 'webview',
    target: 'web',
    mode: 'none',
    entry: './webview/src/index.tsx',
    output: {
      path: path.resolve(__dirname, 'dist/webview'),
      filename: 'webview.js',
    },
    resolve: {
      extensions: ['.ts', '.tsx', '.js', '.jsx'],
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          use: {
            loader: 'ts-loader',
            options: {
              configFile: path.resolve(__dirname, 'webview/tsconfig.json'),
            },
          },
        },
        {
          test: /\.css$/,
          use: [MiniCssExtractPlugin.loader, 'css-loader'],
        },
      ],
    },
    plugins: [
      new MiniCssExtractPlugin({
        filename: 'webview.css',
      }),
    ],
    devtool: 'nosources-source-map',
  },
];
EOF
```

---

## Step 5: Create VSCode launch config

```bash
mkdir -p .vscode
cat > .vscode/launch.json << 'EOF'
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Run Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": [
        "--extensionDevelopmentPath=${workspaceFolder}"
      ],
      "outFiles": [
        "${workspaceFolder}/dist/**/*.js"
      ],
      "preLaunchTask": "npm: watch"
    }
  ]
}
EOF
```

---

## Step 6: Create VSCode tasks config

```bash
cat > .vscode/tasks.json << 'EOF'
{
  "version": "2.0.0",
  "tasks": [
    {
      "type": "npm",
      "script": "watch",
      "problemMatcher": "$tsc-watch",
      "isBackground": true,
      "presentation": {
        "reveal": "never"
      },
      "group": {
        "kind": "build",
        "isDefault": true
      }
    }
  ]
}
EOF
```

---

## Step 7: Create .gitignore

```bash
cat > .gitignore << 'EOF'
node_modules/
dist/
*.vsix
.DS_Store
*.log
EOF
```

---

## Step 8: Create placeholder source files

Create minimal files so webpack can run:

```bash
mkdir -p src
cat > src/extension.ts << 'EOF'
import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext): void {
  console.log('Sprite Atlas Editor is now active');
}

export function deactivate(): void {
  // Cleanup
}
EOF
```

```bash
cat > webview/src/index.tsx << 'EOF'
import React from 'react';
import { createRoot } from 'react-dom/client';

function App(): React.ReactElement {
  return <div>Sprite Atlas Editor</div>;
}

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
EOF
```

---

## Step 9: Install dependencies

Run:
```bash
npm install
```

Expected: `node_modules` folder created, no errors

---

## Step 10: Verify webpack compiles

Run:
```bash
npm run compile
```

Expected: 
- `dist/extension.js` created
- `dist/webview/webview.js` created
- `dist/webview/webview.css` created
- No errors

---

## Step 11: Commit

```bash
git add -A
git commit -m "feat: initialize project structure with TypeScript, webpack, and React"
```
