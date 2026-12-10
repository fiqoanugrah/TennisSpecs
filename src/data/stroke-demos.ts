const outdoorCourt = "https://mixkit.co/free-stock-video/tennis-players-at-an-outdoor-court-869/";
const manPlaying = "https://mixkit.co/free-stock-video/man-playing-tennis-877/";
const womanPlaying = "https://mixkit.co/free-stock-video/tennis-player-during-a-match-876/";

const demos = [
  { id: "forehand-baseline", title: "Forehand dari baseline", kind: "FOREHAND", angle: "REAR", sourceUrl: outdoorCourt },
  { id: "backhand-baseline", title: "Backhand dari baseline", kind: "BACKHAND", angle: "REAR", sourceUrl: outdoorCourt },
  { id: "forehand-samping", title: "Forehand dari samping", kind: "FOREHAND", angle: "SIDE", sourceUrl: womanPlaying },
  { id: "backhand-closeup", title: "Backhand jarak dekat", kind: "BACKHAND", angle: "SIDE", sourceUrl: manPlaying },
  { id: "forehand-closeup", title: "Forehand jarak dekat", kind: "FOREHAND", angle: "SIDE", sourceUrl: manPlaying },
] as const;

export const strokeDemos = demos.map((demo) => ({
  ...demo,
  hand: "RIGHT" as const,
  credit: "Mixkit",
  previewUrl: `/demo/strokes/${demo.id}-preview.mp4`,
  videoUrl: `/demo/strokes/${demo.id}.mp4`,
  posterUrl: `/demo/strokes/${demo.id}.jpg`,
}));
