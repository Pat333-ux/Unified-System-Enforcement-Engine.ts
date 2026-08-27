// Unified-System-Enforcement-Engine.ts
// Deterministic enforcement engine for Beast System 3.0.
// Executes governance rulings, applies constitutional constraints,
// enforces compliance routes, resolves violations, and issues corrective actions.

import {
  UnifiedSystemRegistry,
  EngineDeclaration
} from "./Unified-System-Registry-Core";

import {
  GovernanceLedgerEntry,
  GovernanceLedger
} from "./Unified-System-Governance-Ledger";

import {
  ConstitutionalInvariantSet
} from "./Unified-Constitutional-Invariant-Set";

export interface EnforcementAction {
  id: string;
  engineId: string;
  type: "corrective" | "halt" | "override" | "reinforce";
  detail: string;
  timestamp: number;
}

export interface EnforcementReport {
  timestamp: number;
  actions: ReadonlyArray<EnforcementAction>;
  violations: ReadonlyArray<string>;
  passed: boolean;
}

export class EnforcementEngine {
  private actions: EnforcementAction[] = [];

  constructor(
    private readonly registry: UnifiedSystemRegistry,
    private readonly ledger: GovernanceLedger,
    private readonly invariants: ConstitutionalInvariantSet
  ) {}

  enforce(): EnforcementReport {
    const timestamp = Date.now();
    const violations: string[] = [];

    const entries = this.ledger.list();

    for (const entry of entries) {
      const violation = this.detectViolation(entry);
      if (violation) {
        violations.push(violation);
        this.actions.push(this.createCorrectiveAction(entry, violation));
      }
    }

    return {
      timestamp,
      actions: this.actions,
      violations,
      passed: violations.length === 0
    };
  }

  private detectViolation(entry: GovernanceLedgerEntry): string | null {
    const payload = entry.payload;

    // 1. Invariant violations
    if (payload.invariants) {
      for (const inv of payload.invariants) {
        if (!this.invariants.get(inv)) {
          return `Invariant violation: '${inv}' referenced but not registered.`;
        }
      }
    }

    // 2. Engine existence
    if (payload.engineId) {
      const exists = this.registry
        .listEngines()
        .some(e => e.id === payload.engineId);

      if (!exists) {
        return `Engine '${payload.engineId}' does not exist.`;
      }
    }

    // 3. Governance failures
    if (entry.type === "governance" && payload.resolved === false) {
      return `Unresolved governance action: ${payload.reason}`;
    }

    // 4. Authority failures
    if (entry.type === "authority" && payload.resolution?.resolved === false) {
      return `Authority failure: ${payload.resolution.reason}`;
    }

    // 5. Compliance failures
    if (entry.type === "compliance" && payload.resolved === false) {
      return `Compliance failure: ${payload.reason}`;
    }

    // 6. Constitutional violations
    if (entry.type === "court" && payload.upheld === false) {
      return `Constitutional violation: ${payload.reason}`;
    }

    return null;
  }

  private createCorrectiveAction(
    entry: GovernanceLedgerEntry,
    violation: string
  ): EnforcementAction {
    const timestamp = Date.now();
    const engineId = entry.payload.engineId || "UNKNOWN";

    return {
      id: `ENFORCE:${timestamp}`,
      engineId,
      type: this.determineActionType(violation),
      detail: violation,
      timestamp
    };
  }

  private determineActionType(violation: string): EnforcementAction["type"] {
    if (violation.includes("Constitutional")) return "halt";
    if (violation.includes("Invariant")) return "override";
    if (violation.includes("Compliance")) return "corrective";
    return "reinforce";
  }

  listActions(): ReadonlyArray<EnforcementAction> {
    return this.actions;
  }
}

// Example wiring
export function createEnforcementEngine(
  reg: UnifiedSystemRegistry,
  ledger: GovernanceLedger,
  inv: ConstitutionalInvariantSet
) {
  return new EnforcementEngine(reg, ledger, inv);
}
