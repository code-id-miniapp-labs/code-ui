import { partId, type Scope } from "@code-id-labs/core";
import { pad2 } from "./calendar.date";

export const dom = {
  getRootId(scope: Scope): string {
    return partId(scope, "cal", "root", "r");
  },

  getGridId(scope: Scope): string {
    return partId(scope, "cal", "grid", "g");
  },

  getMonthDomId(scope: Scope, year: number, month: number): string {
    const id = scope.id ?? "c";
    return `cal-${id}-m-${year}-${pad2(month)}`;
  },
};
