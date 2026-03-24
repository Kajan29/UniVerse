/**
 * useCanvasHistory - Undo/Redo functionality for canvas state
 *
 * Maintains a history stack of canvas states and provides undo/redo operations.
 * Uses a simple array-based approach with configurable max history size.
 */

import { useCallback, useRef, useState } from 'react';
import { HeroLayoutState, HistoryEntry, HistoryState } from '../types';

const MAX_HISTORY_SIZE = 50;

interface UseCanvasHistoryReturn {
  /** Current layout state */
  state: HeroLayoutState;
  /** Whether undo is available */
  canUndo: boolean;
  /** Whether redo is available */
  canRedo: boolean;
  /** Number of states in undo stack */
  undoCount: number;
  /** Number of states in redo stack */
  redoCount: number;
  /** Push a new state to history */
  pushState: (newState: HeroLayoutState, description?: string) => void;
  /** Undo to previous state */
  undo: () => void;
  /** Redo to next state */
  redo: () => void;
  /** Clear all history */
  clearHistory: () => void;
  /** Reset to a specific state (clears history) */
  resetTo: (state: HeroLayoutState) => void;
  /** Get description of last action */
  lastActionDescription: string | null;
}

export function useCanvasHistory(initialState: HeroLayoutState): UseCanvasHistoryReturn {
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: initialState,
    future: [],
  });

  // Track the last action description
  const lastDescriptionRef = useRef<string | null>(null);

  const pushState = useCallback((newState: HeroLayoutState, description = 'Edit') => {
    setHistory((prev) => {
      // Create new history entry for current state
      const historyEntry: HistoryEntry = {
        state: prev.present,
        timestamp: Date.now(),
        description,
      };

      // Add current state to past, limit history size
      const newPast = [...prev.past, historyEntry].slice(-MAX_HISTORY_SIZE);

      lastDescriptionRef.current = description;

      return {
        past: newPast,
        present: newState,
        future: [], // Clear future on new action
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;

      const previous = prev.past[prev.past.length - 1];
      const newPast = prev.past.slice(0, -1);

      // Move current state to future
      const futureEntry: HistoryEntry = {
        state: prev.present,
        timestamp: Date.now(),
        description: lastDescriptionRef.current || 'Undo',
      };

      lastDescriptionRef.current = `Undid: ${previous.description}`;

      return {
        past: newPast,
        present: previous.state,
        future: [futureEntry, ...prev.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;

      const next = prev.future[0];
      const newFuture = prev.future.slice(1);

      // Move current state to past
      const pastEntry: HistoryEntry = {
        state: prev.present,
        timestamp: Date.now(),
        description: 'Before redo',
      };

      lastDescriptionRef.current = `Redid: ${next.description}`;

      return {
        past: [...prev.past, pastEntry],
        present: next.state,
        future: newFuture,
      };
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory((prev) => ({
      past: [],
      present: prev.present,
      future: [],
    }));
    lastDescriptionRef.current = null;
  }, []);

  const resetTo = useCallback((state: HeroLayoutState) => {
    setHistory({
      past: [],
      present: state,
      future: [],
    });
    lastDescriptionRef.current = null;
  }, []);

  return {
    state: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undoCount: history.past.length,
    redoCount: history.future.length,
    pushState,
    undo,
    redo,
    clearHistory,
    resetTo,
    lastActionDescription: lastDescriptionRef.current,
  };
}
