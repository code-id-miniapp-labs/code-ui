import { partId, type Scope } from "@code-id-labs/core";

export const dom = {
  getRootId(scope: Scope): string {
    return partId(scope, "dp", "root", "r");
  },

  getTriggerId(scope: Scope): string {
    return partId(scope, "dp", "trigger", "t");
  },
};
