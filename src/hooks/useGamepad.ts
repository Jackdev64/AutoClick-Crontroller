import { useState, useEffect, useRef, useCallback } from 'react';

export const BUTTON_NAMES = [
  'Cross / A',        // 0
  'Circle / B',       // 1
  'Square / X',       // 2
  'Triangle / Y',     // 3
  'L1 / LB',          // 4
  'R1 / RB',          // 5
  'L2 / LT',          // 6
  'R2 / RT',          // 7
  'Share / Select',   // 8
  'Options / Start',  // 9
  'L3',               // 10
  'R3',               // 11
  'D-Pad Up',         // 12
  'D-Pad Down',       // 13
  'D-Pad Left',       // 14
  'D-Pad Right',      // 15
  'Home / Guide',     // 16
  'Touchpad',         // 17
];

export interface GamepadHookOutput {
  connected: boolean;
  gamepadName: string;
  listening: boolean;
  startListening: () => void;
  stopListening: () => void;
  lastPressedButton: number | null;
  activeButtons: number[]; // All currently held down buttons
}

export function useGamepad(): GamepadHookOutput {
  const [connected, setConnected] = useState(false);
  const [gamepadName, setGamepadName] = useState('');
  const [listening, setListening] = useState(false);
  const [lastPressedButton, setLastPressedButton] = useState<number | null>(null);
  const [activeButtons, setActiveButtons] = useState<number[]>([]);
  
  const requestRef = useRef<number>(0);
  const previousButtonsRef = useRef<boolean[]>(Array(20).fill(false));

  const startListening = useCallback(() => {
    setListening(true);
    setLastPressedButton(null);
  }, []);

  const stopListening = useCallback(() => {
    setListening(false);
  }, []);

  useEffect(() => {
    const handleGamepadConnected = (e: GamepadEvent) => {
      setConnected(true);
      setGamepadName(e.gamepad.id);
    };

    const handleGamepadDisconnected = (e: GamepadEvent) => {
      setConnected(false);
      setGamepadName('');
    };

    window.addEventListener('gamepadconnected', handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);

    // Initial check incase gamepad is already connected before map loads
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const activePad = pads.find(p => p !== null);
    if (activePad) {
      setConnected(true);
      setGamepadName(activePad.id);
    }

    return () => {
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
    };
  }, []);

  const getCurrentGamepad = useCallback(() => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    return pads.find(p => p !== null) || null;
  }, []);

  const update = useCallback(() => {
    const pad = getCurrentGamepad();
    if (!pad) {
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    const currentButtonsState = pad.buttons.map(b => b.pressed);
    const newlyPressed: number[] = [];
    const currentlyActive: number[] = [];

    currentButtonsState.forEach((isPressed, index) => {
      if (isPressed) {
        currentlyActive.push(index);
      }
      
      const wasPressed = previousButtonsRef.current[index];
      if (isPressed && !wasPressed) {
        newlyPressed.push(index);
      }
    });

    if (newlyPressed.length > 0) {
      newlyPressed.forEach(btn => {
        if (listening) {
          setLastPressedButton(btn);
          setListening(false); // Stop listening after capturing one
        }
      });
    }

    // Only update state if active buttons length or items changed to prevent crazy re-renders
    setActiveButtons(prev => {
      if (prev.length !== currentlyActive.length || !prev.every((val, i) => val === currentlyActive[i])) {
        return currentlyActive;
      }
      return prev;
    });

    previousButtonsRef.current = currentButtonsState;
    requestRef.current = requestAnimationFrame(update);
  }, [getCurrentGamepad, listening]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  }, [update]);

  return {
    connected,
    gamepadName,
    listening,
    startListening,
    stopListening,
    lastPressedButton,
    activeButtons,
  };
}
