import '../assets/AuthPage.css';
import '../assets/HomePage.css';
// 画面遷移を行う関数
import { useNavigate } from 'react-router-dom';

function HomePage() {
  // 関数をnavigateに代入（以降navigate()で使用できる）
  const navigate = useNavigate();

  return (
    <section className="intro">
      <h2 className="intro-title">今日は誰と指しますか。</h2>
      <ul className="home-actions">
        <li>
          <button className="button init-game-button" onClick={() => navigate("/init-game")}>
            対局する
          </button>
          <p>あなたとAI、またはAI同士で対局します。</p>
        </li>
        <li>
          <button className="button button--sub register-ai-button" onClick={() => navigate("/register/ai")}>
            AIを登録
          </button>
          <p>自作AIのAPIのURLを登録すると、対局相手に選べるようになります。</p>
        </li>
      </ul>
    </section>
  );
};

export default HomePage;
