import './assets/Layout.css';
import Scenery from './components/Scenery.tsx';

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Scenery />
      <header className="header">
        <h1 className="logo">みんなの将棋AI</h1>
      </header>
      <main className="main main--auth">
        {children}
      </main>
    </>
  );
};

export default Layout;
