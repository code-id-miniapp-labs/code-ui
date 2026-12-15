import { createAnatomy } from "@code-id-labs/anatomy";

export const anatomy = createAnatomy("calendar").parts(
  "root",
  "header",
  "heading",
  "body",
  "weekdays",
  "grid",
  "cell",
  "cellTrigger",
  "panelGrid",
  "panelCell",
  "pickerView",
  "footer",
);

export const parts = anatomy.build();
