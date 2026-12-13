[Reference index](../AGENT-REFERENCE.md) · §6

## 6. Untrusted Actions (HyperCard script safety)

Actions dispatched with trust `"untrusted"` (e.g. effects from interpreted
HyperCard stack scripts) must pass **two kernel-enforced checks** before any
handler runs:

1. **Guarded floor** — types matching `ClassicyDesktop*` or `ClassicyWindow*`
   prefixes, plus `ClassicyAppFinderEmptyTrash` and
   `ClassicyAppHCEditSetScript`, are unconditionally unreachable. Nothing can
   opt back in — allowlisting a guarded type has **no effect**.
2. **Deny-by-default allowlist** — the type must also be allowlisted. The
   default allowlist contains exactly one entry: `ClassicyAppOpen` (so a stack
   can open apps with zero host configuration).

APIs:

```ts
import { isUntrustedActionAllowed, registerApp } from '@classicy/classicy'

registerApp({
  id: 'MyHost.app',
  description: "The host's reviewed stack-script effects.",
  actions: {
    ClassicyAppMyCustomEffect: { description: 'Show the score.', scriptable: true },
  },
})

// At a dispatch site handling script-authored action types:
if (!isUntrustedActionAllowed(actionType)) return  // drop quietly
dispatch(action, 'untrusted')                       // the kernel re-checks anyway
```

`scriptable: true` on a `registerApp` action entry is the only way onto the
allowlist (4.0 removed `registerClassicyUntrustedActionAllowlist`): it
allowlists the type AND validates script args against the action's zod
`params` before dispatch. Also exported: `isActionTrustGuarded`, `isActionTrustPermitted`,
`isUntrustedActionAllowlisted`, `getClassicyUntrustedActionAllowlist`,
`checkClassicyActionTrust(trust, type)` (`isActionTrustPermitted` plus the
kernel's `[ClassicyDesktopStateEventReducer] Rejected untrusted action`
warning on refusal) and `classicyActionTrustOf(value)` (fails closed: only the
literal `"trusted"` is trusted).

**Work done on an action's behalf keeps its trust.** Plugin handlers receive
the kernel's trust, normalized, as their third argument; anything a handler
reduces for the action, from inside the reducer, must go through the same
check, forwarding the trust it received or `classicyActionTrustOf(trust)`
(`classicyDesktopStateEventReducer(ds, next, trust)`,
`routeClassicyAppOpenFile(…, trust)`, or `checkClassicyActionTrust` before a
direct handler call). `dispatchToPlugin` carries no trust and is always
trusted. Finder's open-with follows this rule, so a host that declares
`ClassicyAppFinderOpenFile` scriptable (`registerApp`) must **also** declare each
target app's OpenFile type (its declared `<prefix>OpenFile`, or the generic
`ClassicyApp${name}OpenFile`) and, for legacy QuickTime documents,
`ClassicyAppMoviePlayerOpenDocument`. A URL shortcut never opens under
untrusted trust: `ClassicyDesktopOpenUrl` is on the guarded floor. A document
no application opens goes to the remembered or the one offered application
only when the open's trust may reach it (its routed OpenFile type is
permitted), and otherwise shows the Finder's Easy Open dialog whatever the
trust (it opens nothing by itself); the dialog's choice is the user's and
dispatches `ClassicyAppFinderOpenWith` trusted, while an untrusted
`ClassicyAppFinderOpenWith` reaches the chosen application only when its
OpenFile type is permitted, as any routed open.
