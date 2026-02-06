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
