// Interface presets for Makimood Looks: Classic shows everything, Minimal keeps the frame, the looks and Strength.
// Accent colors in the AE look: the action color, the value text and the list selection.
function accent(id, label, color, value, select, selectLine, onColor = "#ffffff") {
  return { id, label, swatch: color, vars: { "--accent": color, "--accent-on": onColor, "--value": value, "--select": select, "--select-line": selectLine } };
}

const ACCENTS = [
  { id: "blue", label: "Blue (After Effects)", swatch: "#2680eb", vars: {} },
  accent("violet", "Violet", "#7b61ff", "#a493ff", "#3b3560", "#5c4fa8"),
  accent("teal", "Teal", "#12a594", "#3ccfbd", "#1f4a46", "#2f7a72"),
  accent("amber", "Amber", "#d9821f", "#f0a54a", "#4f3b22", "#8a6230", "#141414"),
  accent("pink", "Pink", "#d6456f", "#f0789a", "#4f2a37", "#8a3e58"),
  accent("graphite", "Graphite", "#8a8a8a", "#d8d8d8", "#3d3d3d", "#5a5a5a", "#141414"),
];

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
  accents: ACCENTS,
};
