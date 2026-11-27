import './assets/Layout.css';
import Scenery from './components/Scenery.tsx';
// 画面遷移を行うリンクのコンポーネントと画面遷移を行う関数
// NavLink → 今いるページのリンクに active クラスが付く
import { Link, NavLink, useNavigate } from "react-router-dom";
// useRef → <dialog> を開閉するために参照する
import { useRef, useState } from "react";
import type { MouseEvent } from "react";
import { GameGuardContext } from './GameGuard.ts';

function Layout({ children }: { children: React.ReactNode }) {
  // 関数をnavigateに代入（以降navigate()で使用できる）
  const navigate = useNavigate();
  const logoutDialogRef = useRef<HTMLDialogElement>(null);
  const leaveDialogRef = useRef<HTMLDialogElement>(null);

  // 対局中かどうか（GamePage が useGameGuard で知らせる）
  const [isPlaying, setIsPlaying] = useState(false);
  // 対局中に押されたリンクの移動先（確認ダイアログで「移動する」を押したら移る）
  const [leaveTo, setLeaveTo] = useState<string | null>(null);

  const user_name = sessionStorage.getItem("user_name");

  const handleLogout = () => {
    logoutDialogRef.current?.close();
    sessionStorage.clear()
    navigate("/")
  };

  // 対局中にヘッダーのリンクを押したら、移動せずに確認を出す
  const guardLink = (to: string) => (e: MouseEvent) => {
    if (!isPlaying) return;
    e.preventDefault();
    setLeaveTo(to);
    leaveDialogRef.current?.showModal();
  };

  const handleLeave = () => {
    leaveDialogRef.current?.close();
    if (leaveTo) navigate(leaveTo);
  };

  return (
    <>
      <Scenery />
      <header className="header">
        <h1 className="logo"><Link to="/home" onClick={guardLink("/home")}>みんなの将棋AI</Link></h1>
        <nav className="nav">
          <NavLink to="/home" onClick={guardLink("/home")}>ホーム</NavLink>
          <NavLink to="/init-game" onClick={guardLink("/init-game")}>対局する</NavLink>
          <NavLink to="/register/ai" onClick={guardLink("/register/ai")}>AIを登録</NavLink>
          <NavLink to="/setting/ai" onClick={guardLink("/setting/ai")}>自分のAIを編集</NavLink>
          <NavLink to="/setting/user" onClick={guardLink("/setting/user")}>アカウント設定</NavLink>
          <div className="account">
            <span className="user-name">{user_name}</span>
            <button className="logout-button" type="button" onClick={() => logoutDialogRef.current?.showModal()}>ログアウト</button>
          </div>
        </nav>
      </header>
      <main className="main">
        <GameGuardContext.Provider value={setIsPlaying}>
          {children}
        </GameGuardContext.Provider>
      </main>

      {/* ログアウトの確認。<dialog> なので Esc キーでも閉じられる */}
      <dialog
        ref={logoutDialogRef}
        className="confirm-dialog"
        aria-labelledby="logout-title"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      >
        <h2 id="logout-title" className="confirm-title">ログアウトしますか？</h2>
        <p className="confirm-text">進行中の対局は、しばらく操作がないと中断されます。</p>
        <div className="confirm-actions">
          <button type="button" className="button--sub" autoFocus onClick={() => logoutDialogRef.current?.close()}>キャンセル</button>
          <button type="button" onClick={handleLogout}>ログアウトする</button>
        </div>
      </dialog>

      {/* 対局中に別の画面へ移るときの確認 */}
      <dialog
        ref={leaveDialogRef}
        className="confirm-dialog"
        aria-labelledby="leave-title"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      >
        <h2 id="leave-title" className="confirm-title">対局中です。画面を移動しますか？</h2>
        <p className="confirm-text">移動すると、この対局には戻れません。対局はしばらく操作がないと中断されます。</p>
        <div className="confirm-actions">
          <button type="button" className="button--sub" autoFocus onClick={() => leaveDialogRef.current?.close()}>対局を続ける</button>
          <button type="button" onClick={handleLeave}>移動する</button>
        </div>
      </dialog>
    </>
  );
};

export default Layout;
