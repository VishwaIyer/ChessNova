// Stockfish Web Worker wrapper
let stockfish = null;
let isReady = false;
let pendingCallbacks = [];

// Initialize Stockfish
async function initStockfish() {
  if (stockfish) return;
  
  try {
    // Try loading stockfish.js (bundled version)
    importScripts('https://unpkg.com/stockfish@16.0.0/src/stockfish-nnue-16.js');
    stockfish = STOCKFISH();
    
    stockfish.addMessageListener((message) => {
      self.postMessage({ type: 'message', data: message });
      
      if (message === 'uciok' || message === 'readyok') {
        isReady = true;
        self.postMessage({ type: 'ready' });
        // Process pending commands
        pendingCallbacks.forEach(cb => cb());
        pendingCallbacks = [];
      }
      
      // Parse bestmove
      if (message.startsWith('bestmove')) {
        const parts = message.split(' ');
        self.postMessage({ 
          type: 'bestmove', 
          move: parts[1],
          ponder: parts[3] || null
        });
      }
      
      // Parse evaluation info
      if (message.startsWith('info') && message.includes('score')) {
        const scoreMatch = message.match(/score (cp|mate) (-?\d+)/);
        const depthMatch = message.match(/depth (\d+)/);
        const pvMatch = message.match(/pv (.+)/);
        
        if (scoreMatch) {
          self.postMessage({
            type: 'info',
            scoreType: scoreMatch[1],
            score: parseInt(scoreMatch[2]),
            depth: depthMatch ? parseInt(depthMatch[1]) : 0,
            pv: pvMatch ? pvMatch[1].split(' ') : []
          });
        }
      }
    });
    
    stockfish.postMessage('uci');
  } catch (e) {
    self.postMessage({ type: 'error', error: 'Failed to load Stockfish: ' + e.message });
  }
}

function sendCommand(cmd) {
  if (!stockfish) {
    self.postMessage({ type: 'error', error: 'Stockfish not initialized' });
    return;
  }
  
  if (!isReady && cmd !== 'uci' && cmd !== 'isready') {
    pendingCallbacks.push(() => stockfish.postMessage(cmd));
    return;
  }
  
  stockfish.postMessage(cmd);
}

// Handle messages from main thread
self.onmessage = async function(e) {
  const { type, ...data } = e.data;
  
  switch (type) {
    case 'init':
      await initStockfish();
      break;
      
    case 'position':
      sendCommand(`position fen ${data.fen}`);
      if (data.moves && data.moves.length > 0) {
        sendCommand(`position fen ${data.fen} moves ${data.moves.join(' ')}`);
      }
      break;
      
    case 'go':
      const depth = data.depth || 20;
      sendCommand(`go depth ${depth}`);
      break;
      
    case 'stop':
      sendCommand('stop');
      break;
      
    case 'quit':
      sendCommand('quit');
      break;
      
    case 'eval':
      // Set position and evaluate
      sendCommand(`position fen ${data.fen}`);
      sendCommand(`go depth ${data.depth || 20}`);
      break;
      
    default:
      // Raw UCI command
      if (data.command) {
        sendCommand(data.command);
      }
  }
};
