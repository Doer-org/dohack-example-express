import { useState, useCallback } from "react";

export type Player = 1 | -1;
export type Board = (Player | 0)[][];

export interface GameState {
  id: string;
  board: Board;
  currentPlayer: Player;
  gameOver: boolean;
  blackCount: number;
  whiteCount: number;
  createdAt: string;
  lastMove?: { row: number; col: number };
}

export interface GameResponse {
  success: boolean;
  gameState?: GameState;
  validMoves?: [number, number][];
  error?: string;
}

const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'http://localhost:3001/api'  // プロダクション用（Docker内での通信）
  : 'http://localhost:3001/api'; // 開発用

export function useOthelloAPI() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [validMoves, setValidMoves] = useState<[number, number][]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleResponse = useCallback((response: GameResponse) => {
    if (response.success && response.gameState) {
      setGameState(response.gameState);
      setValidMoves(response.validMoves || []);
      setError(null);
    } else {
      setError(response.error || 'エラーが発生しました');
    }
  }, []);

  const initGame = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/games`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const data: GameResponse = await response.json();
      handleResponse(data);
    } catch (err) {
      setError('ゲームの初期化に失敗しました');
      console.error('Init game error:', err);
    } finally {
      setLoading(false);
    }
  }, [handleResponse]);

  const makeMove = useCallback(async (row: number, col: number) => {
    if (!gameState || gameState.gameOver || gameState.currentPlayer !== 1 || loading) {
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/games/${gameState.id}/moves`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ row, col }),
      });
      
      const data: GameResponse = await response.json();
      
      if (data.success) {
        handleResponse(data);
        return true;
      } else {
        setError(data.error || '無効な手です');
        return false;
      }
    } catch (err) {
      setError('手の実行に失敗しました');
      console.error('Make move error:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, [gameState, loading, handleResponse]);

  const makeComputerMove = useCallback(async () => {
    if (!gameState || gameState.gameOver || gameState.currentPlayer !== -1 || loading) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/games/${gameState.id}/computer-move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const data: GameResponse = await response.json();
      handleResponse(data);
    } catch (err) {
      setError('コンピューターの手の実行に失敗しました');
      console.error('Computer move error:', err);
    } finally {
      setLoading(false);
    }
  }, [gameState, loading, handleResponse]);

  const refreshGame = useCallback(async () => {
    if (!gameState || loading) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/games/${gameState.id}`);
      const data: GameResponse = await response.json();
      handleResponse(data);
    } catch (err) {
      setError('ゲーム状態の取得に失敗しました');
      console.error('Refresh game error:', err);
    } finally {
      setLoading(false);
    }
  }, [gameState, loading, handleResponse]);

  const isValidMove = useCallback((row: number, col: number, player: Player) => {
    return validMoves.some(([r, c]) => r === row && c === col);
  }, [validMoves]);

  const getValidMoves = useCallback((player: Player) => {
    if (gameState && gameState.currentPlayer === player) {
      return validMoves;
    }
    return [];
  }, [gameState, validMoves]);

  return {
    gameState,
    validMoves,
    loading,
    error,
    initGame,
    makeMove,
    makeComputerMove,
    refreshGame,
    getValidMoves,
    isValidMove,
  };
}