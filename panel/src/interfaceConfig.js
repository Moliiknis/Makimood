// Interface presets for Makimood Looks: Classic shows everything, Minimal keeps the frame, the looks and Strength.
function accent(id, label, a1, a2, a3, rgb2) {
  return {
    id, label, swatch: `linear-gradient(135deg, ${a1}, ${a2} 55%, ${a3})`,
    vars: { "--a1": a1, "--a2": a2, "--a3": a3, "--mi-accent": a2, "--mi-glow": `rgba(${rgb2}, 0.14)` },
  };
}

export const INTERFACE = {
  key: "makimood.interface.v1",
  title: "Makimood Looks",
  mount: "#gear-slot",
  options: [
    { id: "brand", label: "Logo" },
    { id: "search", label: "Look search" },
    { id: "labels", label: "Button labels" },
    { id: "secondary", label: "Reset and Cancel" },
    { id: "library", label: "Look library" },
    { id: "moods", label: "Look descriptions" },
    { id: "mine", label: "My looks" },
    { id: "inspector", label: "Settings sidebar" },
    { id: "advanced", label: "Wheels, curves, light, toning, film" },
    { id: "status", label: "Preview info" },
  ],
  presets: {
    classic: { density: "comfortable", show: {} },
    minimal: {
      density: "compact",
      show: { brand: false, search: false, labels: false, secondary: false, moods: false, mine: false, advanced: false, status: false },
    },
  },
  accents: [
    { id: "default", label: "Aurora (default)", swatch: "linear-gradient(135deg, #6ee7f9, #a78bfa 55%, #f472b6)", vars: {} },
    accent("ocean", "Ocean", "#67e8f9", "#3b82f6", "#6366f1", "59, 130, 246"),
    accent("mint", "Mint", "#86efac", "#2dd4bf", "#38bdf8", "45, 212, 191"),
    accent("sunset", "Sunset", "#fde68a", "#fb923c", "#f43f5e", "251, 146, 60"),
    accent("rose", "Rose", "#f9a8d4", "#f472b6", "#c084fc", "244, 114, 182"),
    accent("mono", "Mono", "#f4f4f5", "#a1a1aa", "#71717a", "161, 161, 170"),
  ],
};
