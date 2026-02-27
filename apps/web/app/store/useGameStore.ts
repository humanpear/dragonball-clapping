"use client";

import { create } from "zustand";

export type ActionLabel = "기" | "공격" | "에네르기파" | "막기" | "순간이동";

export interface PlayerView {
  nickname: string;
  energy: number;
  lastAction: ActionLabel;
}

export interface BeatView {
  phaseLabel: string;
  timeLeft: string;
  progress: number; // 0..1
  statusLabel: string;
  resultTitle: string;
  resultSubtitle: string;
}

export interface MatchView {
  playerRoundWins: number;
  enemyRoundWins: number;
  resultLabel: "승리" | "패배" | "무승부";
  highlights: string[];
}

export interface ProfileView {
  uid: string;
  nickname: string;
  lastSeenText: string;
  avatarUrl?: string;
}

export interface GameState {
  isLoggedIn: boolean;
  profile?: ProfileView;
  player: PlayerView;
  enemy: PlayerView;
  beat: BeatView;
  match: MatchView;
  setPlayer: (partial: Partial<PlayerView>) => void;
  setEnemy: (partial: Partial<PlayerView>) => void;
  setBeat: (partial: Partial<BeatView>) => void;
  setMatch: (partial: Partial<MatchView>) => void;
  setAuth: (isLoggedIn: boolean) => void;
  setProfile: (profile?: ProfileView) => void;
}

export const useGameStore = create<GameState>((set) => ({
  isLoggedIn: false,
  profile: undefined,
  player: {
    nickname: "손오공",
    energy: 0,
    lastAction: "기",
  },
  enemy: {
    nickname: "베지터",
    energy: 0,
    lastAction: "기",
  },
  beat: {
    phaseLabel: "Beat 1",
    timeLeft: "00:00.0",
    progress: 1,
    statusLabel: "입력 가능",
    resultTitle: "판정 대기",
    resultSubtitle: "히트 / 가드 / 회피",
  },
  match: {
    playerRoundWins: 0,
    enemyRoundWins: 0,
    resultLabel: "무승부",
    highlights: ["총 라운드 0", "최고 연속 무승부 0", "최소 Beat 2.0s"],
  },
  setPlayer: (partial) =>
    set((state) => ({ player: { ...state.player, ...partial } })),
  setEnemy: (partial) =>
    set((state) => ({ enemy: { ...state.enemy, ...partial } })),
  setBeat: (partial) =>
    set((state) => ({ beat: { ...state.beat, ...partial } })),
  setMatch: (partial) =>
    set((state) => ({ match: { ...state.match, ...partial } })),
  setAuth: (isLoggedIn) => set(() => ({ isLoggedIn })),
  setProfile: (profile) => set(() => ({ profile })),
}));
