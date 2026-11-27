import '../assets/Scenery.css';
import { Kiku, Ume, UmePetal, Sensu, Kasumi } from './Wa.tsx';

// 舞い散る梅の花びら（位置・速さ・遅れは固定値にして毎回同じ見た目にする）
const PETALS = [
  { x: 6, d: 19, delay: -2, s: 18, sway: 60 },
  { x: 18, d: 24, delay: -11, s: 14, sway: -40 },
  { x: 33, d: 21, delay: -6, s: 16, sway: 50 },
  { x: 52, d: 27, delay: -17, s: 12, sway: -70 },
  { x: 67, d: 22, delay: -4, s: 17, sway: 40 },
  { x: 79, d: 25, delay: -14, s: 13, sway: -50 },
  { x: 91, d: 20, delay: -9, s: 15, sway: 60 },
];

// 全ページ共通の背景（畳の上の屏風絵）。操作の邪魔をしないよう pointer-events: none
function Scenery() {
  return (
    <div className="scenery" aria-hidden="true">
      {/* 流れる金霞 */}
      <div className="kasumi kasumi--1"><Kasumi /><Kasumi /></div>
      <div className="kasumi kasumi--2"><Kasumi /><Kasumi /></div>

      {/* 右上の大輪の菊と梅 */}
      <Kiku className="scenery-kiku" color="#D9A95B" center="#B8862E" />
      <Kiku className="scenery-kiku scenery-kiku--small" color="#B54A5A" center="#E9C96F" petals={14} />
      <Ume className="scenery-ume scenery-ume--1" color="#C8586A" center="#F3D34A" />

      {/* 左下の扇 */}
      <Sensu className="scenery-sensu" />
      <Ume className="scenery-ume scenery-ume--2" color="#F2EEDD" center="#C99A12" />
      <Ume className="scenery-ume scenery-ume--3" color="#C8586A" center="#F3D34A" />

      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={{
            "--x": `${p.x}vw`, "--d": `${p.d}s`, "--delay": `${p.delay}s`, "--s": `${p.s}px`, "--sway": `${p.sway}px`,
          } as React.CSSProperties}
        >
          <UmePetal />
        </span>
      ))}
    </div>
  );
}

export default Scenery;
