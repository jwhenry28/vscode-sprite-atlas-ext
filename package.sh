#!/bin/bash

npm run vscode:prepublish
vsce package

echo ""
echo "Extension installed"
echo "To install:"
echo "code --install-extension $PWD/sprite-atlas-editor-0.1.0.vsix"