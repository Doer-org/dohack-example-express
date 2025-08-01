import express from 'express';
import cors from 'cors';
import { OthelloEngine } from './othelloEngine';
import { MoveRequest, GameResponse } from './types';

const app = express();
const port = process.env.PORT || 3001;
const othello = new OthelloEngine();

app.use(cors());
app.use(express.json());

app.post('/api/games', (req, res) => {
  try {
    const game = othello.createGame();
    const validMoves = othello.getValidMoves(game.board, game.currentPlayer);
    
    const response: GameResponse = {
      success: true,
      gameState: game,
      validMoves,
    };
    
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'ゲームの作成に失敗しました',
    });
  }
});

app.get('/api/games/:gameId', (req, res) => {
  try {
    const { gameId } = req.params;
    const game = othello.getGame(gameId);
    
    if (!game) {
      return res.status(404).json({
        success: false,
        error: 'ゲームが見つかりません',
      });
    }
    
    const validMoves = othello.getValidMoves(game.board, game.currentPlayer);
    
    const response: GameResponse = {
      success: true,
      gameState: game,
      validMoves,
    };
    
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'ゲーム情報の取得に失敗しました',
    });
  }
});

app.post('/api/games/:gameId/moves', (req, res) => {
  try {
    const { gameId } = req.params;
    const { row, col } = req.body as Omit<MoveRequest, 'gameId'>;
    
    if (typeof row !== 'number' || typeof col !== 'number') {
      return res.status(400).json({
        success: false,
        error: '無効な手です',
      });
    }
    
    const game = othello.makeMove(gameId, row, col);
    
    if (!game) {
      return res.status(400).json({
        success: false,
        error: '無効な手です',
      });
    }
    
    const validMoves = othello.getValidMoves(game.board, game.currentPlayer);
    
    const response: GameResponse = {
      success: true,
      gameState: game,
      validMoves,
    };
    
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '手の実行に失敗しました',
    });
  }
});

app.post('/api/games/:gameId/computer-move', (req, res) => {
  try {
    const { gameId } = req.params;
    
    const game = othello.makeComputerMove(gameId);
    
    if (!game) {
      return res.status(400).json({
        success: false,
        error: 'コンピューターの手の実行に失敗しました',
      });
    }
    
    const validMoves = othello.getValidMoves(game.board, game.currentPlayer);
    
    const response: GameResponse = {
      success: true,
      gameState: game,
      validMoves,
    };
    
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'コンピューターの手の実行に失敗しました',
    });
  }
});

app.delete('/api/games/:gameId', (req, res) => {
  try {
    const { gameId } = req.params;
    const deleted = othello.deleteGame(gameId);
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'ゲームが見つかりません',
      });
    }
    
    res.json({
      success: true,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'ゲームの削除に失敗しました',
    });
  }
});

app.get('/api/games', (req, res) => {
  try {
    const games = othello.getAllGames();
    res.json({
      success: true,
      games,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'ゲーム一覧の取得に失敗しました',
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`Othello API server running on port ${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
});