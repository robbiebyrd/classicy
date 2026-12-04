/**
 * The deny-by-default allowlist of action types an `untrusted` action may
 * reach (ClassicyActionTrust.ts holds the rule and its design notes).
 * `registerApp` adds each action its manifest marks `scriptable: true`; that
 * is the only public way in (4.0 removed
 * `registerClassicyUntrustedActionAllowlist` from the package's API). This
 * module is not part of the API.
 *
 * `ClassicyAppOpen` ships as the sole default entry because opening an app is
 * HyperCard's core function: a stack must work with zero host configuration.
 */
const DEFAULT_UNTRUSTED_ACTION_ALLOWLIST: readonly string[] = [
	"ClassicyAppOpen",
];

const untrustedActionAllowlist = new Set<string>(
	DEFAULT_UNTRUSTED_ACTION_ALLOWLIST,
);

/**
 * Allowlist `actionType` for `untrusted` dispatch. Registering the same type
 * twice is a no-op. It can never grant a type past the kernel floor
 * (`isActionTrustGuarded`), which `isUntrustedActionAllowed` checks too.
 */
export function addClassicyUntrustedActionAllowlistEntry(
	actionType: string,
): void {
	untrustedActionAllowlist.add(actionType);
}

/** True if `actionType` is on the allowlist (the floor not considered). */
export function hasClassicyUntrustedActionAllowlistEntry(
	actionType: string,
): boolean {
	return untrustedActionAllowlist.has(actionType);
}

/** A fresh copy of the allowlist's entries. */
export function listClassicyUntrustedActionAllowlist(): string[] {
	return [...untrustedActionAllowlist];
}
