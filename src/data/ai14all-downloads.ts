// The ONLY place a Phingoo (formerly ai-14all) version or download URL may exist in this repo.
// CI (pnpm check:downloads) verifies every URL resolves and that `version`
// matches the latest published GitHub release tag.
export interface DownloadAsset {
	label: string;
	url: string;
}

// Both lines are rewritten by the Phingoo release workflow
// (scripts/ci/update-ai-creed-downloads.mjs in ai-creed/phingoo); keep their
// exact shape. Releases up to v1.11.0 ship as ai-14all-<ver>-*; Phingoo
// releases ship as phingoo-<ver>-*.
const VERSION = "1.11.0";
const ASSET_PREFIX = "ai-14all";
const BASE = `https://github.com/ai-creed/phingoo/releases/download/v${VERSION}`;

export const AI14ALL_DOWNLOADS = {
	version: VERSION,
	releasePageUrl: "https://github.com/ai-creed/phingoo/releases/latest",
	assets: {
		macUniversal: {
			label: "macOS (universal — intel + apple silicon)",
			url: `${BASE}/${ASSET_PREFIX}-${VERSION}-universal.dmg`,
		},
		macArm64: {
			label: "macOS (apple silicon, native)",
			url: `${BASE}/${ASSET_PREFIX}-${VERSION}-arm64.dmg`,
		},
		windowsX64: {
			label: "windows (x64, unsigned — smartscreen warns once)",
			url: `${BASE}/${ASSET_PREFIX}-${VERSION}-x64-Setup.exe`,
		},
	},
} as const;

export const AI14ALL_DOWNLOAD_ASSETS: readonly DownloadAsset[] = Object.values(
	AI14ALL_DOWNLOADS.assets,
);
