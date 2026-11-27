import './assets/Layout.css';
import Scenery from './components/Scenery.tsx';
// 画面遷移を行うリンクのコンポーネントと画面遷移を行う関数
// NavLink → 今いるページのリンクに active クラスが付く
import { Link, NavLink, useNavigate } from "react-router-dom";
// useRef → <dialog> を開閉するために参照する
import { useRef } from "react";

function Layout({ children }: { children: React.ReactNode }) {
  // 関数をnavigateに代入（以降navigate()で使用できる）
  const navigate = useNavigate();
  const logoutDialogRef = useRef<HTMLDialogElement>(null);

  const user_name = sessionStorage.getItem("user_name");

  const handleLogout = () => {
    logoutDialogRef.current?.close();
    sessionStorage.clear()
    navigate("/")
  };

  return (
    <>
      <Scenery />
      <header className="header">
        <h1 className="logo"><Link to="/home">みんなの将棋AI</Link></h1>
        <nav className="nav">
          <NavLink to="/home">ホーム</NavLink>
          <NavLink to="/init-game">対局する</NavLink>
          <NavLink to="/register/ai">AIを登録</NavLink>
          <NavLink to="/setting/ai">自分のAIを編集</NavLink>
          <NavLink to="/setting/user">アカウント設定</NavLink>
          <div className="account">
            <span className="user-name">{user_name}</span>
            <button className="logout-button" type="button" onClick={() => logoutDialogRef.current?.showModal()}>ログアウト</button>
          </div>
        </nav>
      </header>
      <main className="main">
        {children}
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
    </>
  );
};

export default Layout;
