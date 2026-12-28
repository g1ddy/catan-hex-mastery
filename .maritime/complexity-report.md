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
| `src/game` | 60 | 53 ($C_a$) | 1 ($C_e$) | **0.019** |
| `src/pages` | 3 | 1 ($C_a$) | 5 ($C_e$) | **0.833** |
| `src/styles` | 2 | 2 ($C_a$) | 0 ($C_e$) | **0** |

### 🧹 Dead Code & Dependency Hygiene (knip v6.59.0)
* **Status**: measured (config: fallback)
* **Unused Files**: 1 | **Unused Exports**: 26 | **Unused Types**: 18
* **Unused Dependencies**: 2 | **Unlisted Dependencies**: 0 | **Unresolved Imports**: 0
* _Note: Dead-code findings are reviewable evidence rather than automatically safe deletions; dynamic imports, framework conventions, and test helpers may require explicit entry-point configuration._

**Top Unused File Candidates:**
- `src/game/analysis/index.ts`

**Unused Dependencies:**
- `react` (devDependency in `package.json`)
- `ts-node` (devDependency in `package.json`)


**Last Updated:** 2026-12-28

### 🏥 Repository Health Score: **88.0 / 100**

*   **Formula**: 100 - Penalties for Files exceeding thresholds (LOC > 300, Complexity > 10, Fan-Out > 15).
*   **Total Graph Files**: 145
*   **Measured Files**: 145
*   **Unmeasured Files**: 0

### 🧭 Maintainability Score: **96.7 / 100**
* **Raw Severity Dimensions**: Complexity Excess `0.025` | LOC Excess `0` | Coupling Excess `0.001` | **Dead-Code Ratio**: 20.7%
* **Hotspot Classification**: 89 Active Hotspot(s) | 24 Deletion Candidate(s) | 11 Stability Hub(s)

**Architectural Stability Hubs (Low Complexity, High Fan-In):**
- `src/game/core/constants.ts` (Fan-In: 20, Complexity: 1, Centrality: 0.1401)
- `src/game/core/utils/objectUtils.ts` (Fan-In: 20, Complexity: 4, Centrality: 0.0193)
- `src/game/core/config.ts` (Fan-In: 18, Complexity: 1, Centrality: 0.0203)
- `src/features/shared/types.ts` (Fan-In: 14, Complexity: 1, Centrality: 0.0107)
- `src/features/shared/config/uiConfig.tsx` (Fan-In: 9, Complexity: 1, Centrality: 0.0129)

**Dead / Unused Complexity (Deletion Candidates Before Refactoring):**
- `src/game/analysis/spatialAnalysis.ts` (Score: 79.4, Dead Findings: 1)
- `src/game/analysis/coach.ts` (Score: 75.5, Dead Findings: 1)
- `src/game/rules/queries.ts` (Score: 67.4, Dead Findings: 1)
- `src/features/hud/components/GameControls.tsx` (Score: 66.6, Dead Findings: 1)
- `src/game/ai/catan/CatanRolloutPolicy.ts` (Score: 62.4, Dead Findings: 2)

### 🔥 Top 10 High-Complexity Files (Compound Score)
_Score = (LOC/10) + (Complexity*2) + (FanOut*2) + (Instability*20)_

| File | Score | LOC | Complexity | Fan-Out | Instability | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `src/features/board/components/HexOverlays.tsx` | **87.2** | 148 | 19 | 9 | 0.82 | Active |
| `src/game/Game.ts` | **85.9** | 130 | 9 | 18 | 0.95 | Active |
| `src/game/moves/execution.ts` | **85.3** | 115 | 20 | 8 | 0.89 | Active |
| `src/game/analysis/spatialAnalysis.ts` | **79.4** | 271 | 14 | 5 | 0.71 | 1 unused export(s) |
| `src/features/board/components/HexEdges.tsx` | **78.5** | 140 | 11 | 12 | 0.92 | Active |
| `src/features/game/GameLayout.tsx` | **77.5** | 210 | 7 | 12 | 0.92 | Active |
| `src/bots/logic/OptimalMoveFilter.ts` | **77.4** | 236 | 10 | 8 | 0.89 | Active |
| `src/pages/SetupPage.tsx` | **75.9** | 301 | 6 | 8 | 0.89 | Active |
| `src/game/analysis/coach.ts` | **75.5** | 209 | 11 | 12 | 0.43 | 1 unused export(s) |
| `src/game/analysis/probability.ts` | **72.1** | 188 | 16 | 4 | 0.67 | Active |

### 🧠 Top 10 Logic-Heavy Files (Cyclomatic Complexity)
| File | Max Complexity | LOC |
| :--- | :--- | :--- |
| `src/game/moves/execution.ts` | **20** | 115 |
| `src/features/board/components/HexOverlays.tsx` | **19** | 148 |
| `src/game/analysis/probability.ts` | **16** | 188 |
| `src/game/analysis/spatialAnalysis.ts` | **14** | 271 |
| `src/game/ai/catan/CatanRolloutPolicy.ts` | **12** | 93 |
| `src/features/board/components/HexEdges.tsx` | **11** | 140 |
| `src/features/hud/components/GameNotification.tsx` | **11** | 73 |
| `src/game/analysis/coach.ts` | **11** | 209 |
| `src/game/core/utils/sanitize.ts` | **11** | 73 |
| `src/game/rules/validator.ts` | **11** | 75 |
