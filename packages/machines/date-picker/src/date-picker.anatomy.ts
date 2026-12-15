import { createAnatomy } from "@code-id-labs/anatomy";

export const anatomy = createAnatomy("date-picker").parts(
  "root",
  "trigger",
  "base",
  "leading",
  "leadingIcon",
  "value",
  "placeholder",
  "trailing",
  "trailingIcon",
  "iconInner",
  "loadingIcon",
  "content",
  "header",
  "headerExtra",
  "popoverBody",
  "footer",
  "sheetRoot",
  "sheetBackdrop",
  "sheetContent",
  "sheetHeader",
  "sheetCancel",
  "sheetTitle",
  "sheetConfirm",
  "sheetConfirmDisabled",
  "sheetClose",
  "sheetBody",
  "sheetFooter",
);

export const parts = anatomy.build();
