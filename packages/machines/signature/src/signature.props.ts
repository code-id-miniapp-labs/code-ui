import type { SignatureProps } from "./signature.types";

export const defaultSignatureProps: SignatureProps = {
  paths: null,
  defaultPaths: [],
  drawing: null,
  strokeColor: "",
  strokeWidth: 0,
  backgroundColor: "",
  simulatePressure: null,
  exportType: "png",
  exportQuality: 1,
  disabled: false,
  readOnly: false,
  required: false,
  invalid: null,
  name: "",
  form: "",
  rules: [],
  fieldDisabled: false,
};
