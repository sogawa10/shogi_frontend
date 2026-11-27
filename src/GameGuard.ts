// 対局中に、ヘッダーのリンクで別の画面へ移ってしまうのを防ぐための仕組み
// LayoutHome が「対局中かどうか」を受け取る関数を配り、GamePage が useGameGuard で知らせる
import { createContext, useContext, useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";

export const GameGuardContext = createContext<Dispatch<SetStateAction<boolean>>>(() => {});

export function useGameGuard(playing: boolean) {
  const setPlaying = useContext(GameGuardContext);

  // レイアウトに対局中かどうかを伝える（ページを離れたら解除）
  useEffect(() => {
    setPlaying(playing);
    return () => setPlaying(false);
  }, [playing, setPlaying]);
}
