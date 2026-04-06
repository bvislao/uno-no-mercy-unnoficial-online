export const locales = ['en', 'es'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const localeNames: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
};

export const messages: Record<Locale, Record<string, Record<string, any>>> = {
  en: {
    landing: {
      title: "UNO",
      subtitle: "NO MERCY",
      description: "Experience UNO like never before. Brutal rules, stackable penalties, and zero mercy.",
      enterName: "Enter your name",
      createRoom: "Create Room",
      or: "or",
      roomCode: "ROOM CODE",
      join: "Join",
      noMercyRules: "No Mercy Rules",
      players: "Up to 6 players",
      realtime: "Real-time gameplay",
      noAccount: "No account needed"
    },
    rules: {
      stackablePenalties: {
        title: "Stackable Penalties",
        description: "+2 and +4 cards can be stacked! If you have the matching card, play it instead of drawing."
      },
      chainableEffects: {
        title: "Chainable Effects",
        description: "Skip and Reverse cards can chain! Keep playing to pass the pain to the next player."
      },
      strictUnoRule: {
        title: "Strict UNO Rule",
        description: "Must declare UNO when playing your second-to-last card. Failure = draw 4 cards!"
      },
      sevenZeroRule: {
        title: "7-0 Rule",
        description: "Play a 7 to swap hands with another player. Play a 0 to pass hands to the left."
      }
    },
    lobby: {
      waiting: "Waiting for players...",
      players: "Players",
      ready: "Ready",
      notReady: "Not Ready",
      startGame: "Start Game",
      leaveRoom: "Leave Room",
      shareCode: "Share this code with friends:",
      copyCode: "Copy Code",
      copied: "Copied!",
      settings: "Room Settings",
      maxPlayers: "Max Players",
      turnTimer: "Turn Timer",
      noTimer: "No Timer",
      seconds: "seconds"
    },
    game: {
      yourTurn: "Your Turn",
      drawCard: "Draw Card",
      uno: "UNO!",
      skip: "Skip",
      reverse: "Reverse",
      draw2: "+2",
      draw4: "+4",
      wild: "Wild",
      wildDraw4: "Wild +4",
      chooseColor: "Choose a color",
      playCard: "Play Card",
      cards: "cards",
      winner: "Winner!",
      gameOver: "Game Over",
      playAgain: "Play Again",
      returnToLobby: "Return to Lobby"
    },
    errors: {
      connecting: "Connecting to server...",
      connectionFailed: "Failed to connect to server. Please refresh the page.",
      roomNotFound: "Room not found",
      roomFull: "Room is full",
      notEnoughPlayers: "Need at least 2 players to start"
    },
    connection: {
      connected: "Connected to server",
      connecting: "Connecting..."
    }
  },
  es: {
    landing: {
      title: "UNO",
      subtitle: "SIN MISERICORDIA",
      description: "Experimenta el UNO como nunca antes. Reglas brutales, sanciones apilables y cero Misericordia.",
      enterName: "Ingresa tu nombre",
      createRoom: "Crear Sala",
      or: "o",
      roomCode: "CÓDIGO DE SALA",
      join: "Unirse",
      noMercyRules: "Reglas Sin Misericordia",
      players: "Hasta 6 jugadores",
      realtime: "Juego en tiempo real",
      noAccount: "Sin cuenta necesaria"
    },
    rules: {
      stackablePenalties: {
        title: "Sanciones Apilables",
        description: "¡Las cartas +2 y +4 se pueden apilar! Si tienes la carta correcta, juégala en lugar de robar."
      },
      chainableEffects: {
        title: "Efectos Encadenables",
        description: "¡Las cartas Saltar y Reversa pueden encadenarse! Sigue jugando para pasar el dolor al siguiente jugador."
      },
      strictUnoRule: {
        title: "Regla UNO Estricta",
        description: "¡Debes declarar UNO cuando juegues tu penúltima carta! Falla = ¡roba 4 cartas!"
      },
      sevenZeroRule: {
        title: "Regla 7-0",
        description: "Juega un 7 para cambiar manos con otro jugador. Juega un 0 para pasar las manos a la izquierda."
      }
    },
    lobby: {
      waiting: "Esperando jugadores...",
      players: "Jugadores",
      ready: "Listo",
      notReady: "No Listo",
      startGame: "Iniciar Juego",
      leaveRoom: "Salir de la Sala",
      shareCode: "Comparte este código con amigos:",
      copyCode: "Copiar Código",
      copied: "¡Copiado!",
      settings: "Configuración de Sala",
      maxPlayers: "Máximo de Jugadores",
      turnTimer: "Tiempo por Turno",
      noTimer: "Sin Tiempo",
      seconds: "segundos"
    },
    game: {
      yourTurn: "Tu Turno",
      drawCard: "Robar Carta",
      uno: "¡UNO!",
      skip: "Saltar",
      reverse: "Reversa",
      draw2: "+2",
      draw4: "+4",
      wild: "Comodín",
      wildDraw4: "Comodín +4",
      chooseColor: "Elige un color",
      playCard: "Jugar Carta",
      cards: "cartas",
      winner: "¡Ganador!",
      gameOver: "Fin del Juego",
      playAgain: "Jugar de Nuevo",
      returnToLobby: "Volver al Lobby"
    },
    errors: {
      connecting: "Conectando al servidor...",
      connectionFailed: "Error al conectar al servidor. Por favor recarga la página.",
      roomNotFound: "Sala no encontrada",
      roomFull: "Sala llena",
      notEnoughPlayers: "Se necesitan al menos 2 jugadores para comenzar"
    },
    connection: {
      connected: "Conectado al servidor",
      connecting: "Conectando..."
    }
  }
};

export function getMessages(locale: Locale = defaultLocale) {
  return messages[locale] || messages[defaultLocale];
}

export function t(namespace: string, key: string, locale: Locale = defaultLocale): string {
  const ns = messages[locale]?.[namespace];
  if (!ns) return key;
  const keys = key.split('.');
  let value: any = ns;
  for (const k of keys) {
    value = value?.[k];
  }
  return typeof value === 'string' ? value : key;
}
