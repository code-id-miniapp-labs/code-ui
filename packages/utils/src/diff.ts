const hasOwn = Object.prototype.hasOwnProperty;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasUnsafePathChar(key: string): boolean {
  return (
    key.indexOf(".") !== -1 ||
    key.indexOf("[") !== -1 ||
    key.indexOf("]") !== -1
  );
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    let copy: unknown[] | null = null;
    for (let i = 0; i < value.length; i++) {
      const item = value[i];
      const cleaned = item === undefined ? null : stripUndefined(item);
      if (cleaned !== item && copy === null) {
        copy = value.slice(0, i);
      }
      if (copy !== null) {
        copy.push(cleaned);
      }
    }
    return (copy ?? value) as T;
  }

  if (isPlainObject(value)) {
    let copy: Record<string, unknown> | null = null;
    for (const k in value) {
      if (!hasOwn.call(value, k)) continue;
      const item = value[k];
      if (item === undefined) {
        if (copy === null) {
          copy = {};
          for (const pk in value) {
            if (pk === k) break;
            if (hasOwn.call(value, pk)) copy[pk] = value[pk];
          }
        }
        continue;
      }
      const cleaned = stripUndefined(item);
      if (cleaned !== item && copy === null) {
        copy = {};
        for (const pk in value) {
          if (pk === k) break;
          if (hasOwn.call(value, pk)) copy[pk] = value[pk];
        }
      }
      if (copy !== null) {
        copy[k] = cleaned;
      }
    }
    return (copy ?? value) as T;
  }

  return value;
}

function diffInto(
  prev: unknown,
  next: unknown,
  path: string,
  out: Record<string, unknown>,
): boolean {
  if (Object.is(prev, next)) {
    return false;
  }

  if (typeof next === "function") {
    return false;
  }

  if (next === undefined) {
    if (prev !== undefined && typeof prev !== "function") {
      if (path) {
        out[path] = null;
        return true;
      }
    }
    return false;
  }

  if (
    prev === null ||
    next === null ||
    typeof prev !== "object" ||
    typeof next !== "object"
  ) {
    if (path) {
      out[path] = stripUndefined(next);
      return true;
    }
    return false;
  }

  const prevIsArr = Array.isArray(prev);
  const nextIsArr = Array.isArray(next);
  if (prevIsArr || nextIsArr) {
    if (!prevIsArr || !nextIsArr || next.length < prev.length) {
      out[path] = stripUndefined(next);
      return true;
    }

    const prevLen = prev.length;
    const nextLen = next.length;
    if (nextLen === 0) {
      return false;
    }
    if (prevLen === 0) {
      out[path] = stripUndefined(next);
      return true;
    }

    // Fall back to replacing the whole array on bulk mutations (>=8 items and >=50% changed)
    // to avoid emitting dozens/hundreds of indexed WeChat setData paths.
    let diffCount = nextLen - prevLen;
    for (let i = 0; i < prevLen; i++) {
      if (!Object.is(prev[i], next[i])) {
        diffCount++;
      }
    }
    if (diffCount === 0) {
      return false;
    }
    if (diffCount >= 8 && diffCount * 2 >= nextLen) {
      out[path] = stripUndefined(next);
      return true;
    }

    let changed = false;
    for (let i = 0; i < nextLen; i++) {
      const nextItem = next[i];
      if (i >= prevLen) {
        out[`${path}[${i}]`] =
          nextItem === undefined ? null : stripUndefined(nextItem);
        changed = true;
      } else if (!Object.is(prev[i], nextItem)) {
        if (diffInto(prev[i], nextItem, `${path}[${i}]`, out)) {
          changed = true;
        }
      }
    }
    return changed;
  }

  if (!isPlainObject(prev) || !isPlainObject(next)) {
    if (path) {
      out[path] = stripUndefined(next);
      return true;
    }
    return false;
  }

  let changed = false;

  // Replace parent if a key was deleted (WeChat setData cannot delete keys via dot-paths).
  // When `path` is empty (root-level setData), fall back to nulling deleted root keys.
  for (const k in prev) {
    if (!hasOwn.call(prev, k)) continue;
    const prevVal = prev[k];
    if (prevVal === undefined || typeof prevVal === "function") continue;
    if (
      !hasOwn.call(next, k) ||
      next[k] === undefined ||
      typeof next[k] === "function"
    ) {
      if (path) {
        out[path] = stripUndefined(next);
        return true;
      }
      out[k] = null;
      changed = true;
    }
  }

  if (path) {
    for (const k in next) {
      if (!hasOwn.call(next, k)) continue;
      const nextVal = next[k];
      if (typeof nextVal === "function") continue;
      if (!Object.is(prev[k], nextVal) && hasUnsafePathChar(k)) {
        out[path] = stripUndefined(next);
        return true;
      }
    }
  }

  for (const k in next) {
    if (!hasOwn.call(next, k)) continue;
    const nextVal = next[k];
    if (nextVal === undefined || typeof nextVal === "function") continue;
    const prevVal = prev[k];
    if (Object.is(prevVal, nextVal)) continue;

    const childPath = path ? `${path}.${k}` : k;
    if (!hasOwn.call(prev, k) || typeof prevVal === "function") {
      out[childPath] = stripUndefined(nextVal);
      changed = true;
    } else if (diffInto(prevVal, nextVal, childPath, out)) {
      changed = true;
    }
  }

  return changed;
}

/**
 * Diffs `prev` vs `next` into a minimal WeChat `setData` path patch object,
 * or `null` when nothing changed.
 */
export function diffSnapshot(
  prev: Record<string, any> | undefined,
  next: Record<string, any>,
  prefix?: string,
): Record<string, any> | null {
  if (!prev) {
    const cleaned = stripUndefined(next);
    return prefix ? { [prefix]: cleaned } : cleaned;
  }

  const out: Record<string, any> = {};
  return diffInto(prev, next, prefix ?? "", out) ? out : null;
}
