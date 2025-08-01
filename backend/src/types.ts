export type Player = 1 | -1;
export type Board = (Player | 0)[][];

export interface GameState {
  id: string;
  board: Board;
  currentPlayer: Player;
  gameOver: boolean;
  blackCount: number;
  whiteCount: number;
  createdAt: Date;
  lastMove?: { row: number; col: number };
}

export interface MoveRequest {
  gameId: string;
  row: number;
  col: number;
}

export interface GameResponse {
  success: boolean;
  gameState?: GameState;
  validMoves?: [number, number][];
  error?: string;
}