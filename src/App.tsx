import { CrystalScene } from './components/CrystalScene';
import { Panel } from './components/Panel';
import './App.css';

export default function App() {
  return (
    <div className="app">
      <Panel />
      <main className="viewport">
        <CrystalScene />
        <div className="viewport-badge">Interactive crystal structures</div>
      </main>
    </div>
  );
}
