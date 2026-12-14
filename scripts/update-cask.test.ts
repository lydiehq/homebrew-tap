import { describe, expect, test } from "bun:test";

import { caskVersion, dmgDigests, newestRelease, renderCask, updateCask } from "./update-cask.ts";

const sha = (c: string) => `sha256:${c.repeat(64)}`;

function assets(version: string, suffix = "") {
  return [
    { name: `Lydie-${version}-arm64${suffix}.dmg`, digest: sha("a") },
    { name: `Lydie-${version}-x64${suffix}.dmg`, digest: sha("b") },
    { name: `Lydie-${version}-arm64-mac${suffix}.zip`, digest: sha("c") },
    { name: "alpha-mac.yml", digest: sha("d") },
  ];
}

describe("dmgDigests", () => {
  test("the signed dmg of each arch", () => {
    expect(dmgDigests("2.0.0-alpha.11", assets("2.0.0-alpha.11"))).toEqual({
      arm64: "a".repeat(64),
      x64: "b".repeat(64),
    });
  });

  test("none for unsigned builds, a missing arch or a missing digest", () => {
    expect(dmgDigests("2.0.0-alpha.7", assets("2.0.0-alpha.7", "-unsigned"))).toBeNull();
    expect(dmgDigests("2.0.0", assets("2.0.0").slice(1))).toBeNull();
    expect(
      dmgDigests("2.0.0", [
        { name: "Lydie-2.0.0-arm64.dmg", digest: null },
        { name: "Lydie-2.0.0-x64.dmg", digest: sha("b") },
      ]),
    ).toBeNull();
  });
});

describe("updateCask", () => {
  const cask = (version: string) =>
    renderCask(version, { arm64: "a".repeat(64), x64: "b".repeat(64) });

  test("a first cask, and a newer release replaces the version and both digests", () => {
    const first = updateCask(null, "v2.0.0-alpha.11", assets("2.0.0-alpha.11"));
    expect("cask" in first && caskVersion(first.cask)).toBe("2.0.0-alpha.11");
    const next = updateCask(cask("2.0.0-alpha.9"), "v2.0.0-alpha.10", [
      { name: "Lydie-2.0.0-alpha.10-arm64.dmg", digest: sha("e") },
      { name: "Lydie-2.0.0-alpha.10-x64.dmg", digest: sha("f") },
    ]);
    expect("cask" in next && next.cask).toContain('version "2.0.0-alpha.10"');
    expect("cask" in next && next.cask).toContain(`arm:   "${"e".repeat(64)}"`);
    expect("cask" in next && next.cask).toContain(`intel: "${"f".repeat(64)}"`);
  });

  test("a stable release is newer than its alphas", () => {
    expect("cask" in updateCask(cask("2.0.0-alpha.11"), "v2.0.0", assets("2.0.0"))).toBe(true);
  });

  test("an older or the same release, or an unsigned one, leaves it", () => {
    expect(updateCask(cask("2.0.0-alpha.11"), "v2.0.0-alpha.10", assets("2.0.0-alpha.10"))).toEqual(
      {
        skip: "the cask has 2.0.0-alpha.11, not older than 2.0.0-alpha.10",
      },
    );
    expect(
      "skip" in updateCask(cask("2.0.0-alpha.11"), "v2.0.0-alpha.11", assets("2.0.0-alpha.11")),
    ).toBe(true);
    expect("skip" in updateCask(null, "v2.0.0-alpha.7", assets("2.0.0-alpha.7", "-unsigned"))).toBe(
      true,
    );
    expect("skip" in updateCask(null, "nightly", [])).toBe(true);
  });
});

describe("newestRelease", () => {
  const release = (tag: string, suffix = "", draft = false) => ({
    tag_name: tag,
    draft,
    assets: assets(tag.slice(1), suffix),
  });

  test("the newest published release with signed dmgs", () => {
    const releases = [
      release("v2.0.0-alpha.12", "", true),
      release("v2.0.0-alpha.9"),
      release("v2.0.0-alpha.11"),
      release("v2.0.0-alpha.7", "-unsigned"),
    ];
    expect(newestRelease(releases)?.tag_name).toBe("v2.0.0-alpha.11");
    expect(newestRelease([release("v2.0.0-alpha.7", "-unsigned")])).toBeNull();
  });
});
