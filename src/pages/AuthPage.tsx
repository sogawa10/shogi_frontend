import '../assets/AuthPage.css';
// 画面遷移を行う関数
import { useNavigate } from 'react-router-dom';

function AuthPage() {
  // 関数をnavigateに代入（以降navigate()で使用できる）
  const navigate = useNavigate();

  return (
    <section className="intro">
      <h2 className="intro-title">自作の将棋AIを、<br />盤の上で試そう。</h2>
      <p className="intro-text">
        みんなが作った将棋AIと対局したり、AI同士を対局させたりできるコミュニティサイトです。
      </p>
      <div className="intro-actions">
        <button className="button login-button" onClick={() => navigate("/login")}>
          ログイン
        </button>
        <button className="button button--sub register-button" onClick={() => navigate("/register/user")}>
          新規登録
        </button>
      </div>
    </section>
  );
};

export default AuthPage;
