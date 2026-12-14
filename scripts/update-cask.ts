// Updates Casks/lydie.rb to Lydie's newest published release that has signed dmgs, from the sha256
// digests GitHub keeps for them. .github/workflows/update.yml runs it every hour.
//
// bun scripts/update-cask.ts [--cask Casks/lydie.rb]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

const VERSION = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

type Version = { major: number; minor: number; patch: number; prerelease: (number | string)[] };

function parseVersion(text: string): Version | null {
  const match = VERSION.exec(text.trim());
  if (!match) return null;
  const prerelease = match[4]
    ? match[4].split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part))
    : [];
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease,
  };
}

function compareVersions(a: Version, b: Version): number {
  const core = a.major - b.major || a.minor - b.minor || a.patch - b.patch;
  if (core !== 0) return Math.sign(core);
  if (a.prerelease.length === 0 || b.prerelease.length === 0) {
    return Number(b.prerelease.length > 0) - Number(a.prerelease.length > 0);
  }
  const length = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < length; i++) {
    const x = a.prerelease[i];
    const y = b.prerelease[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return Math.sign(x - y);
    if (typeof x === "number") return -1;
    if (typeof y === "number") return 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

export type Asset = { name: string; digest?: string | null };
export type Digests = { arm64: string; x64: string };

// Only signed builds: an unsigned dmg's name ends in "-unsigned", and Gatekeeper would block it.
export function dmgDigests(version: string, assets: readonly Asset[]): Digests | null {
  const digest = (arch: string) => {
    const asset = assets.find((a) => a.name === `Lydie-${version}-${arch}.dmg`);
    const hex = asset?.digest?.match(/^sha256:([0-9a-f]{64})$/)?.[1];
    return hex ?? null;
  };
  const arm64 = digest("arm64");
  const x64 = digest("x64");
  return arm64 && x64 ? { arm64, x64 } : null;
}

export function caskVersion(cask: string): string | null {
  return cask.match(/^\s*version "([^"]+)"$/m)?.[1] ?? null;
}

// Every release is a GitHub prerelease while Lydie is in alpha, and livecheck's default skips them.
export function renderCask(version: string, sha: Digests): string {
  return `cask "lydie" do
  arch arm: "arm64", intel: "x64"

  version "${version}"
  sha256 arm:   "${sha.arm64}",
         intel: "${sha.x64}"

  url "https://github.com/lydiehq/lydie/releases/download/v#{version}/Lydie-#{version}-#{arch}.dmg",
      verified: "github.com/lydiehq/lydie/"
  name "Lydie"
  desc "Notes, documents and databases in a folder of Markdown files or in the cloud"
  homepage "https://lydie.co/"

  livecheck do
    url :url
    regex(/^v?(\\d+(?:\\.\\d+)+(?:-[a-z]+\\.\\d+)?)$/i)
    strategy :github_releases do |json, regex|
      json.map do |release|
        next if release["draft"]

        release["tag_name"]&.[](regex, 1)
      end
    end
  end

  auto_updates true
  depends_on macos: :ventura

  app "Lydie.app"

  zap trash: [
    "~/Library/Application Support/Lydie",
    "~/Library/Caches/@lydiedesktop-updater",
    "~/Library/Caches/co.lydie.app",
    "~/Library/Caches/co.lydie.app.ShipIt",
    "~/Library/Caches/Lydie",
    "~/Library/HTTPStorages/co.lydie.app",
    "~/Library/Preferences/co.lydie.app.plist",
    "~/Library/Saved Application State/co.lydie.app.savedState",
  ]
end
`;
}

export function updateCask(
  current: string | null,
  tag: string,
  assets: readonly Asset[],
): { cask: string } | { skip: string } {
  const version = tag.replace(/^v/, "");
  const parsed = parseVersion(version);
  if (!parsed) return { skip: `${tag} is not a version` };
  const sha = dmgDigests(version, assets);
  if (!sha) return { skip: `${tag} has no signed dmgs for both arches` };
  const installed = current && caskVersion(current);
  const previous = installed ? parseVersion(installed) : null;
  if (previous && compareVersions(parsed, previous) <= 0) {
    return { skip: `the cask has ${installed}, not older than ${version}` };
  }
  return { cask: renderCask(version, sha) };
}

export type Release = { tag_name: string; draft: boolean; assets: Asset[] };

// The newest release the cask can use: published, with a signed dmg for both arches.
export function newestRelease(releases: readonly Release[]): Release | null {
  let best: { release: Release; version: Version } | null = null;
  for (const release of releases) {
    if (release.draft) continue;
    const version = parseVersion(release.tag_name);
    if (!version || !dmgDigests(release.tag_name.replace(/^v/, ""), release.assets)) continue;
    if (!best || compareVersions(version, best.version) > 0) best = { release, version };
  }
  return best?.release ?? null;
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { cask: { type: "string", default: "Casks/lydie.rb" } } });
  const cask = values.cask!;
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch("https://api.github.com/repos/lydiehq/lydie/releases?per_page=30", {
    headers: {
      accept: "application/vnd.github+json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const release = newestRelease((await response.json()) as Release[]);
  if (!release) {
    console.log("No release with signed dmgs");
    process.exit(0);
  }
  const current = existsSync(cask) ? readFileSync(cask, "utf8") : null;
  const result = updateCask(current, release.tag_name, release.assets);
  if ("skip" in result) {
    console.log(`Cask unchanged: ${result.skip}`);
  } else {
    writeFileSync(cask, result.cask);
    console.log(`Cask updated to ${release.tag_name}`);
  }
}
