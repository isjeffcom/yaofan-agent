function sortValue(value) {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }

  if (value && typeof value === "object") {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        sorted[key] = sortValue(value[key]);
      }
    }
    return sorted;
  }

  return value;
}

export function canonicalizeEvent(event) {
  const clone = structuredClone(event);
  delete clone.id;
  delete clone.signature;
  return JSON.stringify(sortValue(clone));
}
