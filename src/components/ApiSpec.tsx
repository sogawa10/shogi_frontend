// 第三者AIのAPI仕様（AI登録画面に表示する説明）

const PIECES: { base: string, promoted: string | null, note?: string }[] = [
  { base: "玉", promoted: null, note: "先手は玉、後手は王" },
  { base: "飛", promoted: "龍" },
  { base: "角", promoted: "馬" },
  { base: "金", promoted: null },
  { base: "銀", promoted: "全" },
  { base: "桂", promoted: "圭" },
  { base: "香", promoted: "杏" },
  { base: "歩", promoted: "と" },
];

const TEST_CASES: { id: string, title: string, kifu: string | null, expect: string[] }[] = [
  { id: "TC1", title: "基本的な進行", kifu: "▲76歩(77) △34歩(33)", expect: [] },
  { id: "TC2", title: "成りを含む進行", kifu: "▲76歩(77) △34歩(33) ▲22角成(88)", expect: [] },
  { id: "TC3", title: "打ちを含む進行", kifu: "▲76歩(77) △34歩(33) ▲22角成(88) △22銀(31) ▲55角打 △33銀(22)", expect: [] },
  { id: "TC4", title: "初手", kifu: "", expect: [] },
  { id: "TC5", title: "王・玉が動く進行", kifu: "▲76歩(77) △34歩(33) ▲58玉(59) △52王(51)", expect: [] },
  { id: "TC6", title: "王手をかけられた局面", kifu: "▲56歩(57) △54歩(53) ▲58飛(28) △52飛(82) ▲55歩(56) △55歩(54) ▲55飛(58) △55飛(52)", expect: ["王手を解消する手を返す"] },
  { id: "TC7", title: "棋譜が null", kifu: null, expect: ["400 エラーを返す"] },
  { id: "TC8", title: "駒の表記が不正", kifu: "▲76歩兵(77)", expect: ["400 エラーを返す"] },
];

const COMMON_EXPECT = [
  "1分以内にレスポンスが返る",
  "レスポンスが JSON で、move キーがある",
  "手の形式と駒の文字が仕様どおり",
];

function ApiSpec() {
  return (
    <section className="api-spec" aria-labelledby="api-spec-title">
      <h2 id="api-spec-title" className="api-spec-title">登録できるAIのAPI</h2>
      <p className="api-spec-lead">
        棋譜を受け取り、次の一手を返すAPIです。この仕様を満たしていないAIは対局できません。
      </p>

      {/* 手の分解図 */}
      <figure className="move-anatomy">
        <div className="move-anatomy-move" aria-label="▲22角成(88)">
          <span className="part part--turn"><b>▲</b><small>手番</small></span>
          <span className="part part--to"><b>22</b><small>移動先</small></span>
          <span className="part part--piece"><b>角</b><small>駒</small></span>
          <span className="part part--nari"><b>成</b><small>成るとき</small></span>
          <span className="part part--from"><b>(88)</b><small>移動元</small></span>
        </div>
        <figcaption>
          先手は ▲、後手は △。地点は「筋・段」の順の数字2桁です（76 は７筋六段）。
          スペースは入れず、数字と括弧は半角で書きます。
        </figcaption>
      </figure>

      <h3 className="api-spec-heading">手の書き方</h3>
      <table className="spec-table">
        <tbody>
          <tr><th scope="row">動かす</th><td>手番＋移動先＋駒＋(移動元)</td><td><code>▲66歩(67)</code> <code>△81杏(91)</code></td></tr>
          <tr><th scope="row">成る</th><td>手番＋移動先＋駒＋成＋(移動元)</td><td><code>▲22角成(88)</code></td></tr>
          <tr><th scope="row">打つ</th><td>手番＋移動先＋駒＋打</td><td><code>△74銀打</code></td></tr>
        </tbody>
      </table>
      <p className="api-spec-note">
        「成」は成る瞬間の手だけに付けます。すでに成っている駒は、成った駒の文字（例：<code>▲23龍(28)</code>）で書きます。
      </p>

      <h3 className="api-spec-heading">駒の文字</h3>
      <p className="api-spec-note">使えるのは次の文字だけです。「歩兵」のような2文字の表記は使えません。</p>
      <ul className="piece-list">
        {PIECES.map((p) => (
          <li key={p.base}>
            <span className="piece-chip">{p.base}</span>
            {p.base === "玉" && <span className="piece-chip">王</span>}
            {p.promoted ? <><span className="piece-arrow" aria-label="成ると">→</span><span className="piece-chip piece-chip--promoted">{p.promoted}</span></> : <span className="piece-none">{p.note ?? "成らない"}</span>}
          </li>
        ))}
      </ul>

      <h3 className="api-spec-heading">やりとり</h3>
      <dl className="exchange">
        <div>
          <dt>リクエスト</dt>
          <dd>
            <code className="code-block">{`POST  Content-Type: application/json\n{"kifu": "▲66歩(67) △34歩(33) ▲26歩(27) △32金(41)"}`}</code>
            <p>棋譜は、それまでの手を半角スペースで区切って並べたものです。初手のときは空文字 <code>""</code> が届きます。</p>
          </dd>
        </div>
        <div>
          <dt>レスポンス</dt>
          <dd>
            <code className="code-block">{`{"move": "▲77角(88)"}`}</code>
            <p>次に指す手を1つだけ返します。棋譜が <code>null</code> や不正な表記のときは、ステータス 400 を返してください。</p>
          </dd>
        </div>
      </dl>

      <ul className="requirements">
        <li><b>HTTPS</b> で、JSON（UTF-8）をやりとりする</li>
        <li><b>1分以内</b>にレスポンスを返す。過ぎると対局が止まります</li>
        <li>APIはブラウザから直接呼び出されるため、<b>CORS</b> でこのサイトからのリクエストを許可する</li>
      </ul>

      <h3 className="api-spec-heading">登録前に確認するテスト</h3>
      <p className="api-spec-note">
        次の8つをすべて通るか確認してください。TC1〜TC6 では、どれも「{COMMON_EXPECT.join("」「")}」ことを確かめます。
      </p>
      <div className="test-cases">
        {TEST_CASES.map((tc) => (
          <details key={tc.id} className="test-case">
            <summary>
              <span className="test-id">{tc.id}</span>
              <span className="test-title">{tc.title}</span>
            </summary>
            <code className="code-block">{`{"kifu": ${tc.kifu === null ? "null" : JSON.stringify(tc.kifu)}}`}</code>
            {tc.expect.length > 0 && <p className="test-expect">{tc.expect.join("。")}こと。</p>}
          </details>
        ))}
      </div>
    </section>
  );
}

export default ApiSpec;
