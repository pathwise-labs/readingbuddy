export const AVATARS = [
  { id: "lion", face: "🦁", bg: "#FFE3B8" },
  { id: "panda", face: "🐼", bg: "#E6E1F7" },
  { id: "frog", face: "🐸", bg: "#D9F3DC" },
  { id: "bunny", face: "🐰", bg: "#FFE0E8" },
  { id: "koala", face: "🐨", bg: "#DCEBF7" },
  { id: "tiger", face: "🐯", bg: "#FFF0C7" },
];
export const avatarOf = (id: string) => AVATARS.find((a) => a.id === id) ?? AVATARS[0];
export const STICKERS = ["🌈", "🚀", "🦄", "🍩", "⭐", "🎈", "🐳", "🍉", "🦖", "🌻", "🎨", "🐝"];
