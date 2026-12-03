import '../assets/GamePage.css';
import type { Game, KomaType, MochigomaType, Koma, Board, Mochigoma } from '../type.ts';
// urlパスパラメータを取得する / 画面遷移を行う関数
import { useParams, useNavigate } from "react-router-dom";
// useState → 状態を管理する / useEffect → 任意のタイミングで関数を実行する / useRef → DOMを参照する
import { useState, useEffect, useRef } from "react";
// createPortal → 対局結果をヘッダーより前面に出すため <body> 直下に描画する
import { createPortal } from "react-dom";
import { Kiku, UmePetal } from '../components/Wa.tsx';
import { useGameGuard } from '../GameGuard.ts';

type Side = "sente" | "gote";
type Pos = { x: number, y: number };

// 棋譜の1手を分解したもの（例：「▲26歩(27)」）
type ParsedMove = {
  raw: string
  side: Side
  to: Pos
  from: Pos | null   // 打ちの場合は null
  koma: string       // 棋譜上の駒の文字（歩・と・龍など）
  nari: boolean
  drop: boolean
};

type ResultType = "CHECKMATE" | "NYUGYOKU" | "SENNICHITE" | "RENZOKU_OTE_SENNICHITE" | "MAX_MOVE";

// 持ち駒を並べる順番（駒台の表示順）
const MOCHIGOMA_ORDER: MochigomaType[] = ["HISHA", "KAKU", "KIN", "GIN", "KEI", "KYOU", "FU"];

// 打つ駒の文字 → 駒の種類
const DROP_KANJI: Record<MochigomaType, string> = {
  FU: "歩", KYOU: "香", KEI: "桂", GIN: "銀", KIN: "金", KAKU: "角", HISHA: "飛"
};

// 棋譜の駒の文字 → 駒の種類
const KANJI_TO_KOMA: Record<string, KomaType> = {
  "王": "OU", "玉": "OU", "金": "KIN", "銀": "GIN", "全": "GIN", "桂": "KEI", "圭": "KEI",
  "香": "KYOU", "杏": "KYOU", "飛": "HISHA", "龍": "HISHA", "角": "KAKU", "馬": "KAKU", "歩": "FU", "と": "FU"
};

const ZENKAKU = "１２３４５６７８９";
const KANSUJI = "一二三四五六七八九";

// 棋譜の1手を分解する
const parseMove = (raw: string): ParsedMove | null => {
  const m = raw.trim();
  const side: Side | null = m[0] === "▲" ? "sente" : m[0] === "△" ? "gote" : null;
  const tx = Number(m[1]);
  const ty = Number(m[2]);
  if (!side || !(tx >= 1 && tx <= 9) || !(ty >= 1 && ty <= 9)) return null;
  const drop = m[4] === "打";
  const nari = m[4] === "成";
  let from: Pos | null = null;
  if (!drop) {
    const i = m.indexOf("(");
    if (i < 0) return null;
    from = { x: Number(m[i + 1]) - 1, y: Number(m[i + 2]) - 1 };
  }
  return { raw: m, side, to: { x: tx - 1, y: ty - 1 }, from, koma: m[3], nari, drop };
};

// 成った銀・桂・香は、一般的な棋譜では2文字で書く（龍・馬・と はそのまま）
const PROMOTED_DISPLAY: Record<string, string> = { "全": "成銀", "圭": "成桂", "杏": "成香" };

// 成ることができる、まだ成っていない駒
const PROMOTABLE = new Set(["歩", "香", "桂", "銀", "角", "飛"]);

// 敵陣（先手は一〜三段目、後手は七〜九段目）に入っているか
const inEnemyCamp = (side: Side, pos: Pos) => side === "sente" ? pos.y <= 2 : pos.y >= 6;

// 棋譜欄用の表記（例：「▲２六歩」「△同 銀」※同の後ろは全角スペース）
const formatMove = (move: ParsedMove, prev: ParsedMove | null) => {
  const mark = move.side === "sente" ? "▲" : "△";
  const same = prev && prev.to.x === move.to.x && prev.to.y === move.to.y;
  const square = same ? "同　" : `${ZENKAKU[move.to.x]}${KANSUJI[move.to.y]}`;
  const koma = PROMOTED_DISPLAY[move.koma] ?? move.koma;
  // 成れたのに成らなかった手（移動元か移動先が敵陣）は「不成」を付ける
  const narazu = !move.drop && !move.nari && move.from && PROMOTABLE.has(move.koma)
    && (inEnemyCamp(move.side, move.from) || inEnemyCamp(move.side, move.to));
  return `${mark}${square}${koma}${move.nari ? "成" : ""}${narazu ? "不成" : ""}${move.drop ? "打" : ""}`;
};

const samePos = (a: Pos | null | undefined, b: Pos | null | undefined) =>
  !!a && !!b && a.x === b.x && a.y === b.y;

// 盤面を初期化（board[y][x]）
const initBoard = (): Board => {
  const board: Board = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => null));
  const back: KomaType[] = ["KYOU", "KEI", "GIN", "KIN", "OU", "KIN", "GIN", "KEI", "KYOU"];
  back.forEach((type, x) => {
    board[0][x] = { type, owner: "gote", promoted: false };
    board[8][x] = { type, owner: "sente", promoted: false };
  });
  for (let x = 0; x < 9; x++) {
    board[2][x] = { type: "FU", owner: "gote", promoted: false };
    board[6][x] = { type: "FU", owner: "sente", promoted: false };
  }
  board[1][1] = { type: "KAKU", owner: "gote", promoted: false };
  board[1][7] = { type: "HISHA", owner: "gote", promoted: false };
  board[7][7] = { type: "KAKU", owner: "sente", promoted: false };
  board[7][1] = { type: "HISHA", owner: "sente", promoted: false };
  return board;
};

// 持ち駒を初期化
const initMochigoma = (): Mochigoma => ({
  sente: { FU: 0, KIN: 0, GIN: 0, KEI: 0, KYOU: 0, HISHA: 0, KAKU: 0 },
  gote: { FU: 0, KIN: 0, GIN: 0, KEI: 0, KYOU: 0, HISHA: 0, KAKU: 0 }
});

// 棋譜から盤面と持ち駒を復元する（棋譜はサーバーで検証済み）
const replayKifu = (moves: ParsedMove[]) => {
  const board = initBoard();
  const mochigoma = initMochigoma();
  for (const move of moves) {
    const { to, from, side } = move;
    if (move.drop) {
      const type = KANJI_TO_KOMA[move.koma] as MochigomaType;
      board[to.y][to.x] = { type, owner: side, promoted: false };
      mochigoma[side][type] -= 1;
    } else if (from) {
      const koma = board[from.y][from.x];
      if (!koma) throw new Error("invalid kifu");
      const captured = board[to.y][to.x];
      if (captured && captured.type !== "OU") {
        mochigoma[side][captured.type as MochigomaType] += 1;
      }
      board[to.y][to.x] = { ...koma, promoted: koma.promoted || move.nari };
      board[from.y][from.x] = null;
    }
  }
  return { board, mochigoma };
};

// 勝利時に舞う金の紙吹雪と梅の花びら（見た目を毎回そろえるため、位置は番号から決める）
function ResultConfetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 42 }, (_, i) => {
        const style = {
          "--x": `${(i * 37) % 100}vw`,
          "--delay": `${((i * 53) % 30) / 10}s`,
          "--d": `${4 + ((i * 17) % 30) / 10}s`,
          "--spin": `${(i % 2 ? 1 : -1) * (360 + (i * 47) % 360)}deg`,
          "--sway": `${((i * 29) % 80) - 40}px`,
        } as React.CSSProperties;
        if (i % 5 === 0) {
          return <span key={i} className="confetti-piece confetti-piece--petal" style={style}><UmePetal /></span>;
        }
        return <span key={i} className={`confetti-piece confetti-piece--${["gold", "red", "white", "gold"][i % 4]}`} style={style} />;
      })}
    </div>
  );
}

function GamePage() {
  // 関数をnavigateに代入（以降navigate()で使用できる）
  const navigate = useNavigate();

  // useStateを定義
  const [game_state, setGameState] = useState<Game>();
  const [legal_moves, setLegalMoves] = useState<ParsedMove[]>([]);
  // 選択中の駒（盤上の駒 or 持ち駒）
  const [selected, setSelected] = useState<{ kind: "board", pos: Pos } | { kind: "hand", koma: MochigomaType } | null>(null);
  // 成る・成らないを選ぶ途中の手
  const [nari_choice, setNariChoice] = useState<{ to: Pos, nari: string, narazu: string } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [result_type, setResultType] = useState<ResultType | null>(null);
  const [showResult, setShowResult] = useState(true);
  // 背の低い狭い画面で、折りたたんだ棋譜欄を開いているか
  const [kifuOpen, setKifuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 終局後の振り返りで表示している局面（何手目まで指した局面か）。null は最終局面
  const [viewPly, setViewPly] = useState<number | null>(null);

  const kifuListRef = useRef<HTMLOListElement>(null);

  // パラメータからgame_idを取得
  const { game_id } = useParams();

  // トークンを取得
  const token = sessionStorage.getItem("access_token");
  const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
  };

  // ---------- 棋譜から導く値 ----------
  const moves: ParsedMove[] = (game_state?.kifu ?? "")
    .trim()
    .split(" ")
    .filter((m) => m !== "")
    .map(parseMove)
    .filter((m): m is ParsedMove => m !== null);

  const status = game_state?.status;
  // 終局後は棋譜を押して、その時の局面を盤に再現できる
  const isReview = status === "FINISHED";
  const ply = isReview && viewPly !== null ? Math.min(viewPly, moves.length) : moves.length;
  const shownMoves = moves.slice(0, ply);

  let board: Board | null = null;
  let mochigoma: Mochigoma | null = null;
  try {
    ({ board, mochigoma } = replayKifu(shownMoves));
  } catch {
    board = null;
  }

  // 盤に表示している局面の直前の手
  const last_move = ply > 0 ? moves[ply - 1] : null;
  const turn: Side = moves.length % 2 === 0 ? "sente" : "gote";
  const playerType = (side: Side) => side === "sente" ? game_state?.sente_player_type : game_state?.gote_player_type;
  const isUserTurn = status === "PLAYING" && playerType(turn) === "USER";
  // 対局中は、ヘッダーのリンクで別の画面へ移る前に確認を出す
  useGameGuard(status === "PLAYING");
  // ユーザーが後手のときは盤を反転して表示する
  const flipped = game_state?.gote_player_type === "USER";

  // 選択中の駒が動ける手
  const targets = !selected ? [] : legal_moves.filter((m) =>
    selected.kind === "board"
      ? samePos(m.from, selected.pos)
      : m.drop && m.koma === DROP_KANJI[selected.koma]
  );

  // ---------- API ----------
  // タイムアウト付きのAPI呼び出し関数
  const fetchWithTimeout = async (url: string, options: RequestInit, timeout: number) => {
    // fetchを途中でキャンセルするためのオブジェクト
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(id);
    }
  };

  const fetchGame = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/games/${game_id}`, {
        method: "GET",
        headers: authHeaders
      });
      const data = await response.json();
      if (response.ok) {
        setGameState(data);
      } else {
        setError(data.detail);
      };
    } catch {
      setError("⚠ サーバーに接続できません。");
    };
  };

  // 現在の手番の合法手を取得
  const fetchLegalMoves = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/games/${game_id}/legal-moves`, {
        method: "GET",
        headers: authHeaders
      });
      const data = await response.json();
      if (response.ok) {
        setLegalMoves(data.moves.map(parseMove).filter((m: ParsedMove | null) => m !== null));
      } else {
        setError(data.detail);
      };
    } catch {
      setError("⚠ サーバーに接続できません。");
    };
  };

  // 手を指した結果（/moves と /ai-move のレスポンス）を反映
  const applyResult = (data: { result?: string | null, result_type?: ResultType | null }) => {
    if (data.result) {
      setResultType(data.result_type ?? null);
      setShowResult(true);
    };
    fetchGame();
  };

  // 棋譜形式の手をサーバーに送る
  const postMove = async (move: string) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/games/${game_id}/moves`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ move })
    });
    return { response, data: await response.json() };
  };

  const moveAi = async () => {
    if (isThinking || !game_state) return;
    setIsThinking(true);
    try {
      const type = playerType(turn);
      const ai_url = turn === "sente" ? game_state.sente_ai_url : game_state.gote_ai_url;
      if (type === "FIRST_PARTY_AI") {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/games/${game_id}/ai-move`, {
          method: "POST",
          headers: authHeaders
        });
        const data = await response.json();
        if (response.ok) {
          applyResult(data);
        } else {
          setError(data.detail);
        };
      } else if (type === "THIRD_PARTY_AI" && ai_url) {
        // 第三者AIに棋譜を渡して次の手を受け取る
        const response1 = await fetchWithTimeout(ai_url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kifu: game_state.kifu })
        }, 60000);
        const data1 = await response1.json();
        if (!response1.ok) {
          setError(data1.detail ?? "⚠ AIから手を受け取れませんでした。");
          return;
        };
        const { response, data } = await postMove(data1.move);
        if (!response.ok) {
          setError(data.detail);
        } else if (!data.is_legal_move) {
          setError(`⚠ AIが指せない手（${data1.move}）を返しました。`);
        } else {
          applyResult(data);
        };
      } else {
        setError("⚠ プレイヤーが不正です。");
      };
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        setError("⚠ AIの応答が60秒以内に返ってきませんでした。");
      } else {
        setError("⚠ サーバーに接続できません。");
      }
    } finally {
      setIsThinking(false);
    };
  };

  const moveUser = async (move: string) => {
    setSelected(null);
    setNariChoice(null);
    setLegalMoves([]);
    setIsSending(true);
    try {
      const { response, data } = await postMove(move);
      if (!response.ok) {
        setError(data.detail);
      } else if (!data.is_legal_move) {
        setError("⚠ その手は指せません。");
        fetchLegalMoves();
      } else {
        applyResult(data);
      };
    } catch {
      setError("⚠ サーバーに接続できません。");
    } finally {
      setIsSending(false);
    };
  };

  // ---------- クリック操作 ----------
  const clearSelection = () => {
    setSelected(null);
    setNariChoice(null);
  };

  const handleSquareClick = (pos: Pos) => {
    if (!isUserTurn || isSending || !board) return;
    setNariChoice(null);
    const koma = board[pos.y][pos.x];

    // 動ける場所なら指す。成る・成らないの両方が指せるなら選んでもらう
    const candidates = targets.filter((m) => samePos(m.to, pos));
    if (candidates.length > 0) {
      const nari = candidates.find((m) => m.nari);
      const narazu = candidates.find((m) => !m.nari);
      if (nari && narazu) {
        setNariChoice({ to: pos, nari: nari.raw, narazu: narazu.raw });
      } else {
        moveUser(candidates[0].raw);
      };
      return;
    };

    // 自分の駒なら選び直す（同じ駒なら選択を外す）
    if (koma && koma.owner === turn) {
      if (selected?.kind === "board" && samePos(selected.pos, pos)) {
        clearSelection();
      } else {
        setSelected({ kind: "board", pos });
      };
      return;
    };

    // それ以外のマスは動けないので、選択を外すだけ
    clearSelection();
  };

  const handleHandClick = (side: Side, koma: MochigomaType) => {
    if (!isUserTurn || isSending || side !== turn) return;
    setNariChoice(null);
    if (selected?.kind === "hand" && selected.koma === koma) {
      clearSelection();
    } else {
      setSelected({ kind: "hand", koma });
    };
  };

  // ---------- 振り返り ----------
  const goTo = (n: number) => setViewPly(Math.max(0, Math.min(n, moves.length)));

  // ---------- useEffect ----------
  // 対局ページの間だけ、ページ全体のスクロールを止める（棋譜欄の中だけスクロールする）
  useEffect(() => {
    document.body.classList.add("is-game");
    return () => document.body.classList.remove("is-game");
  }, []);

  useEffect(() => {
    setError(null);
    fetchGame();
  }, []);

  // 棋譜が変わったら、ユーザーの手番なら合法手を取得し、AIの手番ならAIに指させる
  useEffect(() => {
    if (!game_state) return;
    clearSelection();
    setLegalMoves([]);
    if (game_state.status !== "PLAYING") return;
    if (playerType(turn) === "USER") {
      fetchLegalMoves();
    } else {
      setError(null);
      moveAi();
    };
  }, [game_state?.kifu, game_state?.status]);

  // 棋譜欄を最新の手までスクロール（振り返り中は表示している手が見える位置まで）
  useEffect(() => {
    const list = kifuListRef.current;
    if (!list) return;
    const current = list.querySelector<HTMLElement>(".is-current");
    if (isReview && current) {
      const top = current.offsetTop - list.offsetTop;
      if (top < list.scrollTop) {
        list.scrollTop = top;
      } else if (top + current.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = top + current.offsetHeight - list.clientHeight;
      };
    } else {
      list.scrollTop = list.scrollHeight;
    };
  }, [moves.length, ply, isReview, showResult, kifuOpen]);

  // 振り返り中は ← → で1手ずつ、Home / End で最初と最後の局面へ
  useEffect(() => {
    if (!isReview || showResult) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      // スライダーは自分で矢印キーを扱うので、二重に動かさない
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const next = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: moves.length }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      setViewPly(Math.max(0, Math.min(next, moves.length)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isReview, showResult, ply, moves.length]);

  // ---------- 表示用 ----------
  const sideName = (side: Side) => side === "sente" ? game_state?.sente_name : game_state?.gote_name;

  const resultReason = () => {
    const reason: Record<ResultType, string> = {
      CHECKMATE: "詰み",
      NYUGYOKU: "入玉宣言",
      SENNICHITE: "千日手",
      RENZOKU_OTE_SENNICHITE: "連続王手の千日手",
      MAX_MOVE: "最大手数に到達",
    };
    return `まで${moves.length}手${result_type ? `で${reason[result_type]}` : ""}`;
  };

  // 対局結果の見せ方。ユーザーが対局者なら勝ち負けをユーザー目線で、AI同士なら勝った側を祝う
  const userSide: Side | null =
    game_state?.sente_player_type === "USER" ? "sente" : game_state?.gote_player_type === "USER" ? "gote" : null;
  const winnerSide: Side | null =
    game_state?.result === "SENTE_WIN" ? "sente" : game_state?.result === "GOTE_WIN" ? "gote" : null;
  const outcome: "win" | "lose" | "draw" =
    !winnerSide ? "draw" : (userSide === null || userSide === winnerSide) ? "win" : "lose";
  const outcomeWord = outcome === "draw" ? "引分" : outcome === "lose" ? "敗北" : "勝利";
  const winnerCaption = winnerSide
    ? `${winnerSide === "sente" ? "▲先手" : "△後手"}　${sideName(winnerSide)}の勝ち`
    : "引き分け";

  // 対局者の名前と駒台
  const renderPlayer = (side: Side, position: "top" | "bottom") => {
    const hand = mochigoma?.[side];
    const isTurn = status === "PLAYING" && turn === side;
    const thinking = isTurn && isThinking;
    return (
      <div className={`player player--${position} ${isTurn ? "is-turn" : ""}`}>
        <div className="player-name-area">
          <span className={`turn-mark turn-mark--${side}`} aria-hidden="true">{side === "sente" ? "▲" : "△"}</span>
          <span className="player-side">{side === "sente" ? "先手" : "後手"}</span>
          <span className="player-name">{sideName(side)}</span>
          {thinking && <span className="player-status">考え中</span>}
        </div>
        <div className="komadai" aria-label={`${side === "sente" ? "先手" : "後手"}の持ち駒`}>
          {hand && MOCHIGOMA_ORDER.filter((koma) => hand[koma] > 0).map((koma) => {
            const isSelected = selected?.kind === "hand" && selected.koma === koma && turn === side;
            const canSelect = isUserTurn && side === turn;
            return (
              <button
                key={koma}
                type="button"
                className={`mochigoma ${isSelected ? "selected" : ""}`}
                disabled={!canSelect}
                aria-pressed={isSelected}
                aria-label={`${DROP_KANJI[koma]} ${hand[koma]}枚`}
                onClick={() => handleHandClick(side, koma)}
              >
                <img
                  src={`/${side}_${koma}.png`}
                  className={`koma koma-${koma} ${flipped ? "gote-view" : ""}`}
                  alt=""
                  draggable={false}
                />
                {hand[koma] > 1 && <span className="mochigoma-num">{hand[koma]}</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // 盤の1マス（row, col は表示上の位置）
  const renderSquare = (row: number, col: number) => {
    if (!board) return null;
    const pos: Pos = flipped ? { x: col, y: 8 - row } : { x: 8 - col, y: row };
    const koma: Koma | null = board[pos.y][pos.x];
    const isFrom = samePos(last_move?.from, pos);
    const isTo = samePos(last_move?.to, pos);
    const isSelected = selected?.kind === "board" && samePos(selected.pos, pos);
    const isTarget = targets.some((m) => samePos(m.to, pos));
    const actionable = isUserTurn && !isSending && (isTarget || koma?.owner === turn);
    const label = `${ZENKAKU[pos.x]}${KANSUJI[pos.y]}${koma ? ` ${koma.owner === "sente" ? "先手" : "後手"}の駒` : ""}${isTarget ? "（ここに指せます）" : ""}`;

    return (
      <button
        key={`${pos.x}-${pos.y}`}
        type="button"
        className={[
          "masu",
          isTo ? "last-to" : "",
          isFrom ? "last-from" : "",
          isSelected ? "selected" : "",
          isTarget ? (koma ? "target target--capture" : "target") : "",
          actionable ? "actionable" : "",
        ].join(" ")}
        aria-label={label}
        tabIndex={actionable ? 0 : -1}
        onClick={() => handleSquareClick(pos)}
      >
        {/* 直前の手のハイライト。手が進むたびに作り直して、一度だけ光らせる */}
        {isTo && <span key={ply} className="last-to-mark" aria-hidden="true" />}
        {koma &&
          <img
            src={`/${koma.owner}_${koma.type}${koma.promoted ? "_nari" : ""}.png`}
            className={`koma koma-${koma.type} ${flipped ? "gote-view" : ""} ${isSelected ? "selected" : ""}`}
            alt=""
            draggable={false}
          />
        }
      </button>
    );
  };

  const top: Side = flipped ? "sente" : "gote";
  const bottom: Side = flipped ? "gote" : "sente";

  return (
    <div className={`game ${isReview ? "is-review" : ""}`}>
      {renderPlayer(top, "top")}

      <div className="board-area">
        <div className="board" role="grid" aria-label="将棋盤">
          {board && Array.from({ length: 9 }, (_, row) =>
            Array.from({ length: 9 }, (_, col) => renderSquare(row, col))
          )}
          {/* 成る・成らないの選択。移動先のマスの位置に重ねて表示する */}
          {nari_choice && (() => {
            const row = flipped ? 8 - nari_choice.to.y : nari_choice.to.y;
            const col = flipped ? nari_choice.to.x : 8 - nari_choice.to.x;
            return (
              <div
                className={`nari-choice ${row >= 7 ? "nari-choice--above" : ""}`}
                style={{ "--row": row, "--col": Math.min(Math.max(col, 1), 7) } as React.CSSProperties}
                role="group"
                aria-label="成りますか"
              >
                <button type="button" autoFocus onClick={() => moveUser(nari_choice.nari)}>成る</button>
                <button type="button" className="button--sub" onClick={() => moveUser(nari_choice.narazu)}>成らない</button>
              </div>
            );
          })()}
        </div>
        {error && <p className="error game-error">{error}</p>}
      </div>

      <aside className={`kifu ${kifuOpen ? "is-open" : ""}`} id="kifu-panel">
        <div className="kifu-head">
          <h2 className="kifu-title">棋譜</h2>
          <span className="kifu-count">{isReview ? `${ply} / ${moves.length}手` : `${moves.length}手`}</span>
          {/* 折りたたみ時だけ表示：盤に表示している手と、開閉ボタン */}
          {last_move
            ? <span className="kifu-latest">{formatMove(last_move, moves[ply - 2] ?? null)}</span>
            : isReview && <span className="kifu-latest">開始局面</span>}
          <button
            type="button"
            className="button--sub kifu-toggle"
            aria-expanded={kifuOpen}
            aria-controls="kifu-panel"
            onClick={() => setKifuOpen(!kifuOpen)}
          >
            {kifuOpen ? "閉じる" : "開く"}
          </button>
        </div>
        <ol className={`kifu-list ${isReview ? "is-review" : ""}`} ref={kifuListRef}>
          {moves.length === 0 && !isReview && <li className="kifu-empty">まだ指されていません。▲先手から指します。</li>}
          {isReview && (
            <li className={ply === 0 ? "is-current" : ""}>
              <button type="button" className="kifu-row" aria-current={ply === 0 ? "step" : undefined} onClick={() => goTo(0)}>
                <span className="kifu-no">0</span>
                <span className="kifu-move kifu-move--start">開始局面</span>
              </button>
            </li>
          )}
          {moves.map((move, i) => {
            const isCurrent = i === ply - 1;
            const content = (
              <>
                <span className="kifu-no">{i + 1}</span>
                <span className="kifu-move">{formatMove(move, moves[i - 1] ?? null)}</span>
                {move.from && <span className="kifu-from">({move.from.x + 1}{move.from.y + 1})</span>}
              </>
            );
            return (
              <li key={i} className={isCurrent ? "is-current" : ""}>
                {isReview
                  ? <button type="button" className="kifu-row" aria-current={isCurrent ? "step" : undefined} onClick={() => goTo(i + 1)}>{content}</button>
                  : <div className="kifu-row">{content}</div>}
              </li>
            );
          })}
        </ol>
        {/* 振り返りの操作。折りたたんだ棋譜欄でも常に出す */}
        {isReview && (
          <div className="kifu-nav" role="group" aria-label="局面を移動">
            <input
              type="range"
              className="kifu-seek"
              min={0}
              max={moves.length}
              value={ply}
              aria-label="表示する手数"
              aria-valuetext={`${ply}手目`}
              onChange={(e) => goTo(Number(e.target.value))}
            />
            <div className="kifu-nav-buttons">
              <button type="button" className="button--sub kifu-step" onClick={() => goTo(0)} disabled={ply === 0} aria-label="最初の局面" title="最初の局面（Home）">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3v10M13 3 6 8l7 5z" /></svg>
              </button>
              <button type="button" className="button--sub kifu-step kifu-step--wide" onClick={() => goTo(ply - 1)} disabled={ply === 0} title="1手戻る（←）">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 3 4 8l7 5z" /></svg>
                戻る
              </button>
              <button type="button" className="button--sub kifu-step kifu-step--wide" onClick={() => goTo(ply + 1)} disabled={ply === moves.length} title="1手進む（→）">
                進む
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l7 5-7 5z" /></svg>
              </button>
              <button type="button" className="button--sub kifu-step" onClick={() => goTo(moves.length)} disabled={ply === moves.length} aria-label="最後の局面" title="最後の局面（End）">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 3v10M3 3l7 5-7 5z" /></svg>
              </button>
            </div>
          </div>
        )}
        {status === "FINISHED" && !showResult &&
          <button type="button" className="button--sub kifu-result-button" onClick={() => setShowResult(true)}>
            結果を表示
          </button>
        }
      </aside>

      {renderPlayer(bottom, "bottom")}

      {/* 対局結果 */}
      {status === "FINISHED" && showResult && createPortal(
        <div className={`game-result game-result--${outcome}`} role="dialog" aria-label={`対局結果：${winnerCaption}`}>
          {outcome === "win" && <ResultConfetti />}
          <div className="result-stage">
            {outcome === "win" ? (
              <>
                <div className="result-rays" aria-hidden="true" />
                <Kiku className="result-kiku" color="#F3D34A" center="#B8202E" petals={20} />
                <div className="result-medal" aria-hidden="true" />
              </>
            ) : (
              <svg className="result-enso" viewBox="-110 -110 220 220" aria-hidden="true">
                <defs>
                  {/* 筆のかすれ */}
                  <filter id="fude">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
                    <feDisplacementMap in="SourceGraphic" in2="n" scale="7" />
                  </filter>
                </defs>
                <circle r="88" pathLength="100" transform="rotate(-70)" filter="url(#fude)" />
              </svg>
            )}
            <h2 className="result-word">{outcomeWord}</h2>
          </div>
          <p className="game-result-winner">{winnerCaption}</p>
          <p className="game-result-reason">{resultReason()}</p>
          <div className="game-result-actions">
            <button type="button" onClick={() => navigate("/home")}>ホームに戻る</button>
            <button type="button" className="button--sub game-result-close" onClick={() => setShowResult(false)}>盤面を見る</button>
          </div>
        </div>,
        document.body
      )}
      {status === "ABORTED" && createPortal(
        <div className="game-result" role="dialog" aria-label="対局の中断">
          <h2 className="game-result-title game-result-title--small">この対局は中断されました</h2>
          <p className="game-result-reason">一定時間操作がなかったか、サーバーでエラーが起きたため中断しました。</p>
          <div className="game-result-actions">
            <button type="button" onClick={() => navigate("/init-game")}>新しく対局する</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default GamePage;
