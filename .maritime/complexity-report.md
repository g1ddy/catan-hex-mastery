## 🚨 Automated Complexity Report

### 📐 Architectural Folder Coupling & Instability Metrics
| Folder / Namespace | Modules | Afferent ($C_a$) | Efferent ($C_e$) | Instability ($I$) |
| :--- | :--- | :--- | :--- | :--- |
| `src` | 4 | 1 ($C_a$) | 9 ($C_e$) | **0.9** |
| `src/adapters` | 5 | 5 ($C_a$) | 4 ($C_e$) | **0.444** |
| `src/bots` | 16 | 5 ($C_a$) | 10 ($C_e$) | **0.667** |
| `src/features/board` | 13 | 1 ($C_a$) | 14 ($C_e$) | **0.933** |
| `src/features/coach` | 11 | 4 ($C_a$) | 10 ($C_e$) | **0.714** |
| `src/features/game` | 7 | 1 ($C_a$) | 19 ($C_e$) | **0.95** |
| `src/features/hud` | 18 | 3 ($C_a$) | 12 ($C_e$) | **0.8** |
| `src/features/shared` | 9 | 28 ($C_a$) | 1 ($C_e$) | **0.034** |
| `src/game` | 59 | 53 ($C_a$) | 1 ($C_e$) | **0.019** |
| `src/pages` | 3 | 1 ($C_a$) | 5 ($C_e$) | **0.833** |
| `src/styles` | 2 | 2 ($C_a$) | 0 ($C_e$) | **0** |

### 🧹 Dead Code & Dependency Hygiene (knip v6.59.0)
* **Status**: measured (config: fallback)
* **Unused Files**: 0 | **Unused Exports**: 1 | **Unused Types**: 0
* **Unused Dependencies**: 0 | **Unlisted Dependencies**: 0 | **Unresolved Imports**: 0
* _Note: Dead-code findings are reviewable evidence rather than automatically safe deletions; dynamic imports, framework conventions, and test helpers may require explicit entry-point configuration._


**Last Updated:** 2026-12-28

### 🏥 Repository Health Score: **89.0 / 100**

*   **Formula**: 100 - Penalties for Files exceeding thresholds (LOC > 300, Complexity > 10, Fan-Out > 15).
*   **Total Graph Files**: 144
*   **Measured Files**: 144
*   **Unmeasured Files**: 0

### 🧭 Maintainability Score: **98.9 / 100**
* **Raw Severity Dimensions**: Complexity Excess `0.025` | LOC Excess `0` | Coupling Excess `0.001` | **Dead-Code Ratio**: 0.7%
* **Hotspot Classification**: 111 Active Hotspot(s) | 1 Deletion Candidate(s) | 10 Stability Hub(s)

**Architectural Stability Hubs (Low Complexity, High Fan-In):**
- `src/game/core/constants.ts` (Fan-In: 20, Complexity: 1, Centrality: 0.1405)
- `src/game/core/utils/objectUtils.ts` (Fan-In: 20, Complexity: 4, Centrality: 0.019)
- `src/game/core/config.ts` (Fan-In: 18, Complexity: 1, Centrality: 0.0201)
- `src/features/shared/types.ts` (Fan-In: 14, Complexity: 1, Centrality: 0.0108)
- `src/features/shared/config/uiConfig.tsx` (Fan-In: 9, Complexity: 1, Centrality: 0.013)

**Dead / Unused Complexity (Deletion Candidates Before Refactoring):**
- `src/game/geometry/staticGeometry.ts` (Score: 34, Dead Findings: 1)

### 🔥 Top 10 High-Complexity Files (Compound Score)
_Score = (LOC/10) + (Complexity*2) + (FanOut*2) + (Instability*20)_

| File | Score | LOC | Complexity | Fan-Out | Instability | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `src/features/board/components/HexOverlays.tsx` | **87.2** | 148 | 19 | 9 | 0.82 | Active |
| `src/game/Game.ts` | **85.9** | 130 | 9 | 18 | 0.95 | Active |
| `src/game/moves/execution.ts` | **85.3** | 115 | 20 | 8 | 0.89 | Active |
| `src/game/analysis/spatialAnalysis.ts` | **80.6** | 259 | 14 | 5 | 0.83 | Active |
| `src/features/board/components/HexEdges.tsx` | **78.5** | 140 | 11 | 12 | 0.92 | Active |
| `src/features/game/GameLayout.tsx` | **77.5** | 210 | 7 | 12 | 0.92 | Active |
| `src/bots/logic/OptimalMoveFilter.ts` | **77.4** | 236 | 10 | 8 | 0.89 | Active |
| `src/game/analysis/coach.ts` | **75** | 204 | 11 | 12 | 0.43 | Active |
| `src/game/analysis/probability.ts` | **74.8** | 188 | 16 | 4 | 0.8 | Active |
| `src/pages/SetupPage.tsx` | **73.1** | 273 | 6 | 8 | 0.89 | Active |

### 🧠 Top 10 Logic-Heavy Files (Cyclomatic Complexity)
| File | Max Complexity | LOC |
| :--- | :--- | :--- |
| `src/game/moves/execution.ts` | **20** | 115 |
| `src/features/board/components/HexOverlays.tsx` | **19** | 148 |
| `src/game/analysis/probability.ts` | **16** | 188 |
| `src/game/analysis/spatialAnalysis.ts` | **14** | 259 |
| `src/game/ai/catan/CatanRolloutPolicy.ts` | **12** | 93 |
| `src/features/board/components/HexEdges.tsx` | **11** | 140 |
| `src/features/hud/components/GameNotification.tsx` | **11** | 73 |
| `src/game/analysis/coach.ts` | **11** | 204 |
| `src/game/core/utils/sanitize.ts` | **11** | 73 |
| `src/game/rules/validator.ts` | **11** | 75 |
