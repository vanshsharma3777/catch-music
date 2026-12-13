export type TimedLyric = {
  id: number;
  text: string;
  start: number;
  end: number;
  songPart: string | null;
  key: string | null;
  isCue: boolean;
  isInstrumental: boolean;
  isBackground: boolean;
};