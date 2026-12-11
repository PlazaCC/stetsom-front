function isAsciiLetterOrDigit(character: string | undefined) {
  if (!character) return false;
  const code = character.charCodeAt(0);
  return (
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122)
  );
}

function isLocalPartCharacter(character: string | undefined) {
  return (
    isAsciiLetterOrDigit(character) ||
    character === "." ||
    character === "_" ||
    character === "+" ||
    character === "-"
  );
}

function isDomainCharacter(character: string | undefined) {
  return isAsciiLetterOrDigit(character) || character === "-";
}

function isValidDomain(domain: string[]) {
  if (domain.length < 2) return false;
  const topLevelLabel = domain[domain.length - 1];
  if (!topLevelLabel || topLevelLabel.length < 2) return false;
  return [...topLevelLabel].every((character) => {
    const code = character.charCodeAt(0);
    return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
  });
}

/** Redacts email-like values before event data reaches first- or third-party providers. */
export function redactAnalyticsEmails(value: string) {
  let output = "";
  let cursor = 0;

  while (cursor < value.length) {
    const at = value.indexOf("@", cursor);
    if (at < 0) break;

    let localStart = at;
    while (localStart > cursor && isLocalPartCharacter(value[localStart - 1])) {
      localStart -= 1;
    }

    const labels: string[] = [];
    let domainEnd = at + 1;
    let labelStart = domainEnd;
    while (isDomainCharacter(value[domainEnd])) domainEnd += 1;
    if (domainEnd > labelStart) labels.push(value.slice(labelStart, domainEnd));
    while (value[domainEnd] === ".") {
      labelStart = domainEnd + 1;
      let nextEnd = labelStart;
      while (isDomainCharacter(value[nextEnd])) nextEnd += 1;
      if (nextEnd === labelStart) break;
      labels.push(value.slice(labelStart, nextEnd));
      domainEnd = nextEnd;
    }

    if (localStart < at && isValidDomain(labels)) {
      output += `${value.slice(cursor, localStart)}[email]`;
      cursor = domainEnd;
    } else {
      output += value.slice(cursor, at + 1);
      cursor = at + 1;
    }
  }

  return output + value.slice(cursor);
}

export function sanitizeAnalyticsProperties(
  properties: Record<string, string | number | boolean>,
) {
  return Object.fromEntries(
    Object.entries(properties).map(([key, value]) => [
      key,
      typeof value === "string"
        ? redactAnalyticsEmails(value)
            .replace(/\b\d{10,}\b/g, "[number]")
            .slice(0, 120)
        : value,
    ]),
  );
}

/** Keep a bounded local pathname; strip query strings, fragments and foreign URLs. */
export function sanitizeAnalyticsPath(path: string | undefined) {
  if (!path) return undefined;
  try {
    const parsed = new URL(path, "https://analytics.invalid");
    if (parsed.origin !== "https://analytics.invalid") return undefined;
    return redactAnalyticsEmails(parsed.pathname)
      .replace(/\b\d{10,}\b/g, "[number]")
      .slice(0, 180);
  } catch {
    return undefined;
  }
}
