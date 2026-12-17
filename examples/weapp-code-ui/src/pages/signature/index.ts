import { useToast } from "@code-id-labs/composables";

const toast = useToast();

const SAMPLE_PATHS = [
  "M 32 92 L 42 74 Q 52 56 64 78 Q 76 100 94 70 Q 112 40 128 84 Q 144 106 168 72 L 198 68",
  "M 110 104 L 146 98 Q 178 92 214 96",
];

Page({
  data: {
    strokeCount: 0,
    isEmpty: true,
    activePenColor: "",
    activePenWidth: 3,
    simulatePressure: true,
    penColors: [
      { label: "Auto", value: "" },
      { label: "Ink Blue", value: "#1d4ed8" },
      { label: "Crimson", value: "#dc2626" },
      { label: "Emerald", value: "#059669" },
    ],
    previewUrl: "",
    previewFormat: "",
    samplePaths: SAMPLE_PATHS,
    signatureRules: [
      { required: true, message: "Please sign before submitting." },
    ],
  },

  onDrawEnd(e: WechatMiniprogram.CustomEvent<{ strokeCount: number; empty: boolean }>) {
    if (
      this.data.strokeCount !== e.detail.strokeCount ||
      this.data.isEmpty !== e.detail.empty
    ) {
      this.setData({
        strokeCount: e.detail.strokeCount,
        isEmpty: e.detail.empty,
      });
    }
  },

  onSignatureChange(e: WechatMiniprogram.CustomEvent<{ strokeCount: number; empty: boolean }>) {
    if (
      this.data.strokeCount !== e.detail.strokeCount ||
      this.data.isEmpty !== e.detail.empty
    ) {
      this.setData({
        strokeCount: e.detail.strokeCount,
        isEmpty: e.detail.empty,
      });
    }
  },

  onSignatureClear() {
    this.setData({
      strokeCount: 0,
      isEmpty: true,
      previewUrl: "",
      previewFormat: "",
    });
  },

  selectPenColor(e: WechatMiniprogram.TouchEvent) {
    const color = String(e.currentTarget.dataset.color ?? "");
    this.setData({ activePenColor: color });
  },

  togglePressure() {
    this.setData({ simulatePressure: !this.data.simulatePressure });
  },

  onUndoTap() {
    const sig = this.selectComponent("#mainSignature") as any;
    sig?.undo?.();
  },

  onRedoTap() {
    const sig = this.selectComponent("#mainSignature") as any;
    sig?.redo?.();
  },

  onClearTap() {
    const sig = this.selectComponent("#mainSignature") as any;
    sig?.clear?.();
  },

  async onExportPng() {
    const sig = this.selectComponent("#mainSignature") as any;
    if (!sig || sig.empty) {
      toast.add({ title: "Please draw a signature first", color: "warning" });
      return;
    }
    try {
      const tempFilePath = await sig.toTempFilePath({
        type: "png",
        backgroundColor: "#ffffff",
      });
      if (tempFilePath) {
        this.setData({ previewUrl: tempFilePath, previewFormat: "PNG" });
        toast.add({ title: "Exported PNG image", color: "success" });
      }
    } catch {
      const dataUrl = await sig.getDataUrl({
        type: "png",
        backgroundColor: "#ffffff",
      });
      if (dataUrl) {
        this.setData({ previewUrl: dataUrl, previewFormat: "PNG Data URL" });
      }
    }
  },

  async onExportSvg() {
    const sig = this.selectComponent("#mainSignature") as any;
    if (!sig || sig.empty) {
      toast.add({ title: "Please draw a signature first", color: "warning" });
      return;
    }
    const svgUrl = await sig.getDataUrl({
      type: "svg",
      backgroundColor: "#ffffff",
    });
    if (svgUrl) {
      this.setData({ previewUrl: svgUrl, previewFormat: "SVG" });
      toast.add({ title: "Exported SVG Data URL", color: "success" });
    }
  },

  onPreviewTap() {
    if (!this.data.previewUrl || this.data.previewUrl.startsWith("data:")) return;
    wx.previewImage({ urls: [this.data.previewUrl] });
  },

  submitForm() {
    const form = this.selectComponent("#sigForm") as any;
    form?.submit?.();
  },

  resetForm() {
    const form = this.selectComponent("#sigForm") as any;
    form?.reset?.();
  },

  onFormSubmit(e: WechatMiniprogram.CustomEvent<{ valid: boolean; values: Record<string, any> }>) {
    if (e.detail.valid) {
      const count = Array.isArray(e.detail.values.agreementSignature)
        ? e.detail.values.agreementSignature.length
        : 0;
      toast.add({
        title: `Signed & submitted (${count} stroke${count === 1 ? "" : "s"})`,
        color: "success",
      });
    } else {
      toast.add({ title: "Signature is required", color: "danger" });
    }
  },
});
