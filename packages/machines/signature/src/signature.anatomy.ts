import { createAnatomy } from "@code-id-labs/anatomy";

export const anatomy = createAnatomy("signature").parts(
  "root",
  "label",
  "control",
  "canvas",
  "placeholder",
  "guide",
  "controls",
  "undoTrigger",
  "clearTrigger",
  "footer",
);

export const parts = anatomy.build();
