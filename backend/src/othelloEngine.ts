import { Player, Board, GameState } from './types';
import { v4 as uuidv4 } from 'uuid';

const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export class OthelloEngine {
  private games: Map<string, GameState> = new Map();

  createGame(): GameState {
    const id = uuidv4();
    const board: Board = Array(8).fill(null).map(() => Array(8).fill(0));
    
    board[3][3] = -1;
    board[3][4] = 1;
    board[4][3] = 1;
    board[4][4] = -1;

    const gameState: GameState = {
      id,
      board,
      currentPlayer: 1,
      gameOver: false,
      blackCount: 2,
      whiteCount: 2,
      createdAt: new Date(),
    };

    this.games.set(id, gameState);
    return gameState;
  }

  getGame(id: string): GameState | undefined {
    return this.games.get(id);
  }

  canFlipInDirection(
    board: Board,
    row: number,
    col: number,
    dx: number,
    dy: number,
    player: Player
  ): boolean {
    let x = row + dx;
    let y = col + dy;
    let hasOpponent = false;

    while (x >= 0 && x < 8 && y >= 0 && y < 8) {
      if (board[x][y] === 0) return false;
      if (board[x][y] === -player) {
        hasOpponent = true;
      } else if (board[x][y] === player) {
        return hasOpponent;
      }
      x += dx;
      y += dy;
    }
    return false;
  }

  isValidMove(board: Board, row: number, col: number, player: Player): boolean {
    if (board[row][col] !== 0) return false;

    for (let [dx, dy] of DIRECTIONS) {
      if (this.canFlipInDirection(board, row, col, dx, dy, player)) {
        return true;
      }
    }
    return false;
  }

  getValidMoves(board: Board, player: Player): [number, number][] {
    const moves: [number, number][] = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if (this.isValidMove(board, row, col, player)) {
          moves.push([row, col]);
        }
      }
    }
    return moves;
  }

  flipDiscsInDirection(
    board: Board,
    row: number,
    col: number,
    dx: number,
    dy: number,
    player: Player
  ): void {
    if (!this.canFlipInDirection(board, row, col, dx, dy, player)) return;

    let x = row + dx;
    let y = col + dy;

    while (x >= 0 && x < 8 && y >= 0 && y < 8) {
      if (board[x][y] === -player) {
        board[x][y] = player;
      } else if (board[x][y] === player) {
        break;
      }
      x += dx;
      y += dy;
    }
  }

  updateCounts(board: Board): { blackCount: number; whiteCount: number } {
    let blackCount = 0;
    let whiteCount = 0;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if (board[row][col] === 1) {
          blackCount++;
        } else if (board[row][col] === -1) {
          whiteCount++;
        }
      }
    }

    return { blackCount, whiteCount };
  }

  makeMove(gameId: string, row: number, col: number): GameState | null {
    const game = this.games.get(gameId);
    if (!game || game.gameOver || game.currentPlayer !== 1) {
      return null;
    }

    if (!this.isValidMove(game.board, row, col, game.currentPlayer)) {
      return null;
    }

    const newBoard = game.board.map(row => [...row]);
    newBoard[row][col] = game.currentPlayer;

    for (let [dx, dy] of DIRECTIONS) {
      this.flipDiscsInDirection(newBoard, row, col, dx, dy, game.currentPlayer);
    }

    const { blackCount, whiteCount } = this.updateCounts(newBoard);
    const nextPlayer = -game.currentPlayer as Player;

    const blackMoves = this.getValidMoves(newBoard, 1);
    const whiteMoves = this.getValidMoves(newBoard, -1);
    const gameOver = blackMoves.length === 0 && whiteMoves.length === 0;

    const updatedGame: GameState = {
      ...game,
      board: newBoard,
      currentPlayer: nextPlayer,
      gameOver,
      blackCount,
      whiteCount,
      lastMove: { row, col },
    };

    this.games.set(gameId, updatedGame);
    return updatedGame;
  }

  countFlips(board: Board, row: number, col: number, player: Player): number {
    let totalFlips = 0;

    for (let [dx, dy] of DIRECTIONS) {
      if (this.canFlipInDirection(board, row, col, dx, dy, player)) {
        let x = row + dx;
        let y = col + dy;
        let flips = 0;

        while (x >= 0 && x < 8 && y >= 0 && y < 8) {
          if (board[x][y] === -player) {
            flips++;
          } else if (board[x][y] === player) {
            totalFlips += flips;
            break;
          }
          x += dx;
          y += dy;
        }
      }
    }

    return totalFlips;
  }

  makeComputerMove(gameId: string): GameState | null {
    const game = this.games.get(gameId);
    if (!game || game.gameOver || game.currentPlayer !== -1) {
      return null;
    }

    const validMoves = this.getValidMoves(game.board, -1);

    if (validMoves.length === 0) {
      const blackMoves = this.getValidMoves(game.board, 1);
      const updatedGame: GameState = {
        ...game,
        currentPlayer: 1,
        gameOver: blackMoves.length === 0,
      };
      this.games.set(gameId, updatedGame);
      return updatedGame;
    }

    const corners = validMoves.filter(([row, col]) => (row === 0 || row === 7) && (col === 0 || col === 7));
    let bestMove: [number, number];

    if (corners.length > 0) {
      bestMove = corners[0];
    } else {
      const edges = validMoves.filter(([row, col]) => row === 0 || row === 7 || col === 0 || col === 7);
      if (edges.length > 0) {
        bestMove = edges[0];
      } else {
        bestMove = validMoves[0];
        let maxFlips = 0;

        for (let move of validMoves) {
          const flips = this.countFlips(game.board, move[0], move[1], -1);
          if (flips > maxFlips) {
            maxFlips = flips;
            bestMove = move;
          }
        }
      }
    }

    return this.makeComputerMoveAt(gameId, bestMove[0], bestMove[1]);
  }

  private makeComputerMoveAt(gameId: string, row: number, col: number): GameState | null {
    const game = this.games.get(gameId);
    if (!game) return null;

    const newBoard = game.board.map(row => [...row]);
    newBoard[row][col] = -1;

    for (let [dx, dy] of DIRECTIONS) {
      this.flipDiscsInDirection(newBoard, row, col, dx, dy, -1);
    }

    const { blackCount, whiteCount } = this.updateCounts(newBoard);

    const blackMoves = this.getValidMoves(newBoard, 1);
    const whiteMoves = this.getValidMoves(newBoard, -1);
    const gameOver = blackMoves.length === 0 && whiteMoves.length === 0;

    let nextPlayer: Player = 1;
    if (blackMoves.length === 0 && !gameOver) {
      nextPlayer = -1;
    }

    const updatedGame: GameState = {
      ...game,
      board: newBoard,
      currentPlayer: nextPlayer,
      gameOver,
      blackCount,
      whiteCount,
      lastMove: { row, col },
    };

    this.games.set(gameId, updatedGame);
    return updatedGame;
  }

  deleteGame(id: string): boolean {
    return this.games.delete(id);
  }

  getAllGames(): GameState[] {
    return Array.from(this.games.values());
  }
}