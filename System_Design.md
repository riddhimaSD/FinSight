# FinSight — Professional System Design Document

> **Responsible Impact-Based Forecasting Copilot** · v1.0
> *A unified reference synthesising System Architecture, Data & Model Design, UX Design, and Engineering Constraints.*

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [High-Level Architecture](#2-high-level-architecture)
3. [End-to-End Data Flow](#3-end-to-end-data-flow)
4. [Core Engine Pipeline](#4-core-engine-pipeline)
5. [Data & Model Design](#5-data--model-design)
   - 5.1 [Data Model](#51-data-model)
   - 5.2 [Forecasting Models](#52-forecasting-models)
   - 5.3 [Trust Score Logic](#53-trust-score-logic)
   - 5.4 [Anomaly Detection](#54-anomaly-detection)
   - 5.5 [Scenario Simulation](#55-scenario-simulation)
   - 5.6 [LLM Engine Roles](#56-llm-engine-roles)
6. [UX & User Journey](#6-ux--user-journey)
   - 6.1 [Target Users](#61-target-users)
   - 6.2 [User Journey Flow](#62-user-journey-flow)
   - 6.3 [UI Component Map](#63-ui-component-map)
7. [Engineering Constraints & Trade-offs](#7-engineering-constraints--trade-offs)
   - 7.1 [System Constraints](#71-system-constraints)
   - 7.2 [Edge Cases](#72-edge-cases)
   - 7.3 [Engineering Trade-offs](#73-engineering-trade-offs)
8. [Scalability & Extensibility](#8-scalability--extensibility)
9. [Risk Register](#9-risk-register)
10. [Future Roadmap](#10-future-roadmap)
11. [Design Principles Summary](#11-design-principles-summary)

---

## 1. Executive Overview

**FinSight** is an AI-powered financial forecasting copilot designed for SME cash flow analysis. It ingests univariate time-series financial data, produces short-to-medium-horizon forecasts (7–90 days), attaches statistically rigorous uncertainty bounds, detects historical anomalies, and explains all findings in plain business language via an LLM.

The system is built on **three core guarantees**:

| Guarantee | Description |
|-----------|-------------|
| **Honest Uncertainty** | Forecasts are always accompanied by a mathematically derived conformal prediction interval — never a stylistic error bar. |
| **LLM as Narrator, Not Oracle** | Every metric the LLM references (trust score, anomaly count, delta) is pre-computed before the LLM is invoked. |
| **Resilience** | If any external dependency (LLM, live data feed) fails, the API returns valid data from hardcoded domain-specific fallbacks. |

---

## 2. High-Level Architecture

```mermaid
graph TB
    classDef fe     fill:#dbeafe,stroke:#2563eb,color:#1e3a5f,font-weight:bold
    classDef be     fill:#dcfce7,stroke:#16a34a,color:#14532d,font-weight:bold
    classDef engine fill:#fef3c7,stroke:#b45309,color:#78350f,font-weight:bold
    classDef llm    fill:#ede9fe,stroke:#6d28d9,color:#3b0764,font-weight:bold
    classDef data   fill:#fff1f2,stroke:#be123c,color:#881337,font-weight:bold
    classDef cfg    fill:#f1f5f9,stroke:#475569,color:#0f172a,font-weight:bold

    subgraph Frontend["React Frontend  —  TypeScript + Recharts"]
        UI_Domain["Domain Selector"]
        UI_Chart["Forecast Chart + Confidence Cone"]
        UI_Trust["Trust Score Badge"]
        UI_Scenario["Scenario Simulation Panel"]
        UI_Insight["Impact Insight Panel"]
        UI_Anomaly["Anomaly Markers & List"]
        UI_Backtest["Backtest Metrics Bar"]
    end

    subgraph Backend["FastAPI Backend  —  Python / Uvicorn"]
        API_Forecast["/api/forecast"]
        API_Ingest["/api/ingest"]
        API_Docs["/docs  (Swagger)"]
        DATASETS["In-Memory DATASETS dict\n(pandas DataFrames)"]
    end

    subgraph Engines["Computation Engines"]
        ME["Math Engine\nmath_engine.py\nMA · ETS · MLP · LR\nTrust Score · Anomalies"]
        CE["Conformal Engine\nconformal_engine.py\nJackknife+  ·  Bounds"]
        LE["LLM Engine\nllm_engine.py\nIntent Parsing · Narrative"]
    end

    subgraph Providers["LLM Providers"]
        Ollama["Ollama  (local)"]
        Claude["Anthropic Claude"]
        OpenAI["OpenAI GPT"]
    end

    subgraph LiveData["Live Data Pipeline"]
        LP["live_pipeline.py"]
        YF["Yahoo Finance  (yfinance)"]
    end

    subgraph Config["Configuration"]
        CFG["config.yaml\ndomains · seasonality\ntrust thresholds · LLM provider"]
    end

    Frontend -->|"POST /api/forecast\nForecastRequest JSON"| API_Forecast
    API_Forecast --> ME
    ME -->|"ETS forecast array + series"| CE
    CE -->|"bounds + opacity scores"| LE
    ME -->|"summary statistics"| LE
    LE -->|"narrative JSON"| API_Forecast
    API_Forecast -->|"ForecastResponse JSON"| Frontend

    LP -->|"POST /api/ingest\n(row-by-row)"| API_Ingest
    API_Ingest --> DATASETS
    DATASETS --> ME
    YF --> LP

    LE --> Ollama
    LE --> Claude
    LE --> OpenAI

    CFG --> Backend
    CFG --> Engines

    class UI_Domain,UI_Chart,UI_Trust,UI_Scenario,UI_Insight,UI_Anomaly,UI_Backtest fe
    class API_Forecast,API_Ingest,API_Docs,DATASETS be
    class ME,CE engine
    class LE,Ollama,Claude,OpenAI llm
    class LP,YF data
    class CFG cfg
```

### Component Summary

| Component | Technology | Role |
|-----------|------------|------|
| **FastAPI Backend** | Python / Uvicorn | API orchestration — routes requests, manages datasets in RAM |
| **Math Engine** | statsmodels, sklearn, numpy | Runs MA, ETS, MLP, and LR models in a single pass |
| **Conformal Engine** | numpy / Jackknife+ | Generates distribution-free prediction intervals |
| **LLM Engine** | Ollama / Claude / OpenAI | Parses NL intent; generates narrative from model output |
| **Live Pipeline** | yfinance, requests | Bootstraps and streams real-time data into the backend |
| **React Frontend** | Recharts, TypeScript | Renders chart, confidence cone, trust indicator, scenario UI |

---

## 3. End-to-End Data Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant BE as FastAPI Backend
    participant ME as Math Engine
    participant CE as Conformal Engine
    participant LE as LLM Engine
    participant LP as Live Pipeline
    participant YF as Yahoo Finance

    Note over BE: Startup — config.yaml loaded,<br/>CSVs read into RAM (DATASETS dict)

    LP ->> YF: Fetch 365 days of financial data
    YF -->> LP: Historical OHLCV rows
    LP ->> BE: POST /api/ingest  (row-by-row)
    BE ->> BE: Upsert into in-memory DataFrame

    User ->> FE: Select domain + horizon (or NL query)
    FE ->> BE: POST /api/forecast  {domain, horizon_days, nl_query?}

    alt NL query present
        BE ->> LE: parse_nl_intent(nl_query)
        LE -->> BE: SimulationParams JSON
    end

    BE ->> ME: run_math_engine(series, horizon, scenario?)
    ME ->> ME: Run MA · ETS · MLP · LR models
    ME ->> ME: Compute trust score (CV of MA / ETS / LR)
    ME ->> ME: Flag anomalies (30-day rolling sigma)
    ME ->> ME: Apply scenario shocks (if active)
    ME -->> BE: forecast arrays + trust + anomalies + backtest metrics

    BE ->> CE: run_conformal_engine(ets_forecast, series)
    CE ->> CE: Jackknife+ LOO on trailing 30-pt holdout
    CE ->> CE: Compute q-hat (90th-pct residual quantile)
    CE ->> CE: Apply sqrt-t expanding buffer → upper / lower bounds
    CE -->> BE: bounds[] + opacity_score[]

    BE ->> LE: generate_narrative(summary_stats)
    LE -->> BE: {headline, recommendation, narrative, data_quality}

    BE ->> BE: Merge into ForecastResponse (ChartPoint[] + metadata)
    BE -->> FE: ForecastResponse JSON

    FE ->> FE: Render chart, cone, trust badge, narrative
    FE -->> User: Interactive dashboard
```

---

## 4. Core Engine Pipeline

```mermaid
flowchart LR
    classDef raw    fill:#f1f5f9,stroke:#475569,color:#0f172a,font-weight:bold
    classDef model  fill:#dbeafe,stroke:#2563eb,color:#1e3a5f
    classDef conf   fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef llmn   fill:#ede9fe,stroke:#6d28d9,color:#3b0764
    classDef step   fill:#fef3c7,stroke:#b45309,color:#78350f

    RAW["Raw Time-Series\npandas DataFrame"]

    subgraph MathEngine["Math Engine  —  math_engine.py"]
        direction TB
        SORT["Sort by date ascending"]
        MA["Moving Average\n7-day rolling mean"]
        ETS["Holt-Winters ETS\nAdditive trend\nMultiplicative seasonality"]
        MLP["MLP Regressor\n7-lag window · 32 to 16 hidden\nIterative multi-step"]
        LR["Linear Regression\nGlobal time-index trend anchor"]
        TRUST["Trust Score\nCV(MA, ETS, LR)\nC = 10000 / (sigma + 1)"]
        ANOM["Anomaly Detector\n30-day centred rolling window\n+/- 2.5 sigma threshold"]
        BT["Backtesting\nETS on series minus horizon\nvs series tail"]
        SCENE["Scenario Shocks\nMagnitude ramp (linspace)\nPayment delay (15% + 1.5x recoup)"]
    end

    subgraph ConformalEngine["Conformal Engine  —  conformal_engine.py"]
        direction TB
        JK["Jackknife+ LOO CV\n30-pt trailing holdout"]
        QHAT["q-hat  =  90th-pct\nresidual quantile"]
        BOUNDS["Upper / Lower Bounds\nq-hat x sqrt-t expansion"]
        OPAC["Opacity Score\n1.0 day 1  to  0.2 day 30"]
    end

    subgraph LLMEngine["LLM Engine  —  llm_engine.py"]
        direction TB
        PARSE["Intent Parser\nNL to SimulationParams JSON\nFew-shot + regex fallback"]
        NARR["Narrative Generator\nSummary stats to JSON\nheadline · recommendation\nnarrative · data_quality"]
        FALLBK["Hardcoded Fallback\nDomain-specific insights\nFires on timeout or error"]
    end

    RAW --> MathEngine
    ETS --> ConformalEngine
    MathEngine --> LLMEngine
    ConformalEngine --> LLMEngine

    SORT --> MA & ETS & MLP & LR
    MA & ETS & LR --> TRUST
    RAW --> ANOM
    ETS --> BT
    ETS --> SCENE

    JK --> QHAT --> BOUNDS --> OPAC
    PARSE -.->|"pre-forecast\n(if NL query)"| SCENE
    NARR --> FALLBK

    class RAW raw
    class SORT,MA,ETS,MLP,LR,TRUST,ANOM,BT,SCENE step
    class JK,QHAT,BOUNDS,OPAC conf
    class PARSE,NARR,FALLBK llmn
```

---

## 5. Data & Model Design

### 5.1 Data Model

```mermaid
erDiagram
    DOMAIN {
        string domain_id PK
        string name
        string csv_path
        int    seasonality_period
        string currency
        string unit
        string fallback_narrative
    }

    TIMESERIES_ROW {
        date   date      PK
        float  value
        string user_id   FK
        string domain_id FK
    }

    INGEST_REQUEST {
        string domain
        date   date
        float  value
        string user_id
    }

    FORECAST_REQUEST {
        string domain
        int    horizon_days
        string nl_query
        float  scenario_magnitude
        int    payment_delay_days
    }

    FORECAST_RESPONSE {
        array  data
        string trust_label
        int    avg_trust_score
        int    anomaly_count
        float  scenario_impact_delta
        object backtest
        object insight
    }

    CHART_POINT {
        date   date
        float  actual
        float  ets_forecast
        float  mlp_forecast
        float  ma_forecast
        float  lr_forecast
        float  upper_bound
        float  lower_bound
        float  opacity_score
        int    trust_score
        bool   is_anomaly
    }

    LLM_NARRATIVE {
        string headline
        string recommendation
        string narrative
        string data_quality
    }

    DOMAIN ||--o{ TIMESERIES_ROW : "contains"
    FORECAST_REQUEST ||--|| FORECAST_RESPONSE : "produces"
    FORECAST_RESPONSE ||--o{ CHART_POINT : "includes"
    FORECAST_RESPONSE ||--|| LLM_NARRATIVE : "contains"
    INGEST_REQUEST }o--|| DOMAIN : "targets"
```

**Pre-configured Domains:**

| Domain | Description | Seasonality Period |
|--------|-------------|-------------------|
| `sme_revenue` | Daily gross revenue for a UK SME | 7 (weekly) |
| `retail_banking` | Customer checking account running balance | 30 (monthly) |
| `agri_prices` | Onion commodity price in Rs/quintal (Maharashtra Mandi) | 52 (annual / weekly) |

**Preprocessing Rules:**

| Rule | Behaviour |
|------|-----------|
| Sorting | DataFrame sorted ascending by date on every request — ingest may insert out-of-order rows |
| Type casting | Value column cast to `float64`; dates parsed with `pd.to_datetime()` |
| No imputation | Missing dates pass through to statsmodels as-is |
| No normalisation | All models operate in original currency / unit space |
| Minimum guard | Soft minimum of 30 points (`min_data_points` in `config.yaml`) |

---

### 5.2 Forecasting Models

```mermaid
flowchart TD
    classDef primary  fill:#dbeafe,stroke:#2563eb,color:#1e3a5f,font-weight:bold
    classDef fallback fill:#fef9c3,stroke:#a16207,color:#3d2000
    classDef danger   fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef output   fill:#dcfce7,stroke:#16a34a,color:#14532d,font-weight:bold

    SERIES["Historical Series\nunivariate float64 array"]

    SERIES --> MA_MODEL["Moving Average\n7-day rolling mean\nFlat repeat across horizon"]
    SERIES --> ETS_MODEL["Holt-Winters ETS\nAdditive trend\nMultiplicative seasonality\nPrimary forecast line"]
    SERIES --> MLP_MODEL["MLP Regressor\n7-lag window features\n32 to 16 hidden units\nIterative multi-step"]
    SERIES --> LR_MODEL["Linear Regression\nOLS on time index\nGlobal macro trend anchor"]

    ETS_MODEL -->|"len < 2 x period?"| ETS_FB1["Trend-only ETS\ndrop seasonal component"]
    ETS_FB1   -->|"still fails?"| ETS_FB2["Naive linear extrapolation\nlast value + mean diff x t"]

    MLP_MODEL -->|"len < 14 points?"| MLP_FB["Fall back to\n7-day Moving Average"]

    MA_MODEL & ETS_MODEL & LR_MODEL --> TRUST_CALC["Trust Score\nCoefficient of Variation"]
    MLP_MODEL -.->|"supplementary signal\nexcluded from trust score"| OUTPUT

    TRUST_CALC --> OUTPUT["Merged Forecast Arrays\nTrust Score + Labels"]

    class SERIES primary
    class MA_MODEL,ETS_MODEL,MLP_MODEL,LR_MODEL primary
    class ETS_FB1,MLP_FB fallback
    class ETS_FB2 danger
    class TRUST_CALC,OUTPUT output
```

| Model | Horizon Fit | Why Included |
|-------|-------------|--------------|
| **Moving Average (7-day)** | 0–14 days | Zero-parameter baseline; impossible to overfit; sanity-check anchor |
| **Holt-Winters ETS** | 7–90 days | Captures weekly / monthly cycles natively; fast to fit; well-understood failure modes |
| **MLP Regressor** | 7–30 days | Non-linear supplement; kept shallow (32, 16) to avoid overfitting on small SME datasets |
| **Linear Regression** | Any | Prevents ETS from extrapolating unrealistic spikes; interpretable slope |

---

### 5.3 Trust Score Logic

```mermaid
flowchart LR
    classDef input  fill:#dbeafe,stroke:#2563eb,color:#1e3a5f
    classDef calc   fill:#fef3c7,stroke:#b45309,color:#78350f,font-weight:bold
    classDef high   fill:#dcfce7,stroke:#16a34a,color:#14532d,font-weight:bold
    classDef medium fill:#fef9c3,stroke:#ca8a04,color:#3d2000,font-weight:bold
    classDef low    fill:#fde8d8,stroke:#ea580c,color:#7c2d12,font-weight:bold
    classDef crit   fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d,font-weight:bold

    MA_P["MA prediction\n(day t)"]
    ETS_P["ETS prediction\n(day t)"]
    LR_P["LR prediction\n(day t)"]

    MA_P & ETS_P & LR_P --> CV["Coefficient of Variation\nCV = sigma(MA, ETS, LR) / mu(MA, ETS, LR)"]
    CV --> C_CALC["Scaling Constant\nC = 10000 / (historical sigma + 1)\nclamped between 50 and 300"]
    C_CALC --> SCORE["Trust score  =  max(0, 100 - CV x C)"]
    SCORE --> AVG["Average Trust\nacross forecast horizon"]

    AVG --> HIGH{">= 60?"}
    HIGH -->|Yes| L_HIGH["HIGH\nGreen forecast line\nConfident LLM tone"]
    HIGH -->|No| MED{">= 30?"}
    MED -->|Yes| L_MED["MEDIUM\nAmber forecast line"]
    MED -->|No| LOW2{">= 15?"}
    LOW2 -->|Yes| L_LOW["LOW\nRed forecast line"]
    LOW2 -->|No| L_CRIT["CRITICAL\nLLM leads with\nexplicit warning"]

    class MA_P,ETS_P,LR_P input
    class CV,C_CALC,SCORE,AVG calc
    class L_HIGH high
    class L_MED medium
    class L_LOW low
    class L_CRIT crit
```

> **Note:** The MLP forecast is excluded from the trust score computation intentionally. Including a non-linear model in the CV calculation would conflate model diversity with model quality.

---

### 5.4 Anomaly Detection

```mermaid
flowchart TD
    classDef input  fill:#f1f5f9,stroke:#475569,color:#0f172a,font-weight:bold
    classDef proc   fill:#dbeafe,stroke:#2563eb,color:#1e3a5f
    classDef flag   fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d,font-weight:bold
    classDef clean  fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef out    fill:#ede9fe,stroke:#6d28d9,color:#3b0764

    SERIES2["Historical Series"]
    WINDOW["30-day Centred Rolling Window\nat each point t"]
    MEAN["Local mean"]
    STD["Local standard deviation"]
    THRESH["Deviation test\n|value - mean| greater than 2.5 x std"]
    ANOMALY["Anomaly Record\ndate · actual · expected\ndeviation in sigma units\ndirection: spike / dip\nhuman-readable label"]
    CLEAN["Normal point\n(no action)"]
    LLM_PROMPT["Injected into LLM prompt\n1-2 plausible business causes\nActionable next steps"]
    CHART_MARKER["Rendered on chart\nTriangle marker at anomaly date"]

    SERIES2 --> WINDOW
    WINDOW --> MEAN
    WINDOW --> STD
    MEAN & STD --> THRESH
    THRESH -->|"Yes — flag"| ANOMALY
    THRESH -->|"No"| CLEAN
    ANOMALY --> LLM_PROMPT
    ANOMALY --> CHART_MARKER

    class SERIES2 input
    class WINDOW,MEAN,STD,THRESH proc
    class ANOMALY flag
    class CLEAN clean
    class LLM_PROMPT,CHART_MARKER out
```

---

### 5.5 Scenario Simulation

```mermaid
flowchart TD
    classDef input   fill:#f1f5f9,stroke:#475569,color:#0f172a,font-weight:bold
    classDef llmbox  fill:#ede9fe,stroke:#6d28d9,color:#3b0764
    classDef params  fill:#dbeafe,stroke:#2563eb,color:#1e3a5f,font-weight:bold
    classDef shock   fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef result  fill:#dcfce7,stroke:#16a34a,color:#14532d,font-weight:bold

    subgraph Input["Scenario Input"]
        NL["Natural Language Query\n'What if my biggest client delays\npayment by 30 days?'"]
        SLIDERS["Numeric Sliders\nmagnitude · payment_delay_days"]
    end

    NL -->|"LLM Intent Parser\nparse_nl_intent"| PARAMS
    NL -->|"Regex fallback\n(if LLM unreachable)"| PARAMS
    SLIDERS --> PARAMS["SimulationParams\n{magnitude, payment_delay_days}"]

    PARAMS --> BASELINE["Baseline Forecast Arrays\nMA · ETS · MLP · LR"]

    BASELINE --> DRIFT["Magnitude Drift\nlinspace(0, magnitude, horizon)\nLinear ramp applied to ETS"]
    BASELINE --> DELAY["Payment Delay Shock\nDays 1 to N: 15% of projected\nDay N+1: 1.5x recoup spike"]

    DRIFT & DELAY --> DELTA["Scenario Impact Delta\nDelta = sum(scenario ETS) - sum(baseline ETS)\nCumulative net difference"]

    DELTA --> LLM_NARR["LLM Narrative\nExplicitly states delta\nRecommends action"]
    DELTA --> BANNER["UI Impact Banner\n'This scenario reduces projected\nrevenue by £8,400 over 30 days'"]

    class NL,SLIDERS input
    class PARAMS params
    class BASELINE params
    class DRIFT,DELAY shock
    class DELTA,LLM_NARR,BANNER result
```

---

### 5.6 LLM Engine Roles

```mermaid
flowchart LR
    classDef input  fill:#f1f5f9,stroke:#475569,color:#0f172a
    classDef prompt fill:#ede9fe,stroke:#6d28d9,color:#3b0764
    classDef output fill:#dbeafe,stroke:#2563eb,color:#1e3a5f,font-weight:bold
    classDef fallbk fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d

    subgraph PreForecast["Pre-Forecast: Intent Parsing"]
        NL_IN["NL Query\ne.g. 'drop 20% if sales fall'"]
        FEW_SHOT["Few-shot prompt\nchain-of-thought examples\nTemp 0.0  ·  seed 42"]
        REGEX["Regex fallback\nextract percentages + day counts"]
        SP["SimulationParams JSON\ntarget_metric · magnitude\ndirection · payment_delay_days"]

        NL_IN --> FEW_SHOT
        FEW_SHOT -->|"LLM reachable"| SP
        FEW_SHOT -->|"LLM unreachable"| REGEX
        REGEX --> SP
    end

    subgraph PostForecast["Post-Forecast: Narrative Generation"]
        STATS["Summary Context\nforecast min / max\navg trust score\nanomaly list\nconformal confidence\nscenario delta"]
        NARR_OUT["JSON Narrative\nheadline · recommendation\nnarrative · data_quality"]
        FALLBACK["Hardcoded Fallback\nDomain-specific insights\nFires on timeout or error"]

        STATS --> NARR_OUT
        NARR_OUT -->|"call fails"| FALLBACK
    end

    TRUST_LABEL["Trust Label\nHIGH / MEDIUM / LOW / CRITICAL"]
    TRUST_LABEL -->|"Tone directive in prompt"| NARR_OUT

    class NL_IN,STATS,TRUST_LABEL input
    class FEW_SHOT,REGEX prompt
    class SP,NARR_OUT output
    class FALLBACK fallbk
```

> **Key constraint:** The LLM never sees raw time-series data. It receives only pre-computed summary statistics and writes language around them. It cannot alter or produce forecast values.

---

## 6. UX & User Journey

### 6.1 Target Users

```mermaid
mindmap
  root((FinSight Users))
    SME Owners
      Non-technical
      Cash flow decision makers
      Consume LLM headline and recommendation
      Need plain language with no jargon
    Finance Managers
      Comfortable with numbers
      Validate forecasts
      Consume anomaly list, scenario sliders, backtest metrics
      Need control and auditability
    Bank Analysts and Fintech
      Technical users
      API-first interaction
      Consume conformal bounds, trust logic, scenario delta
      Need Swagger docs and precise numeric outputs
```

### 6.2 User Journey Flow

```mermaid
flowchart TD
    classDef terminal fill:#1e3a5f,stroke:#1e3a5f,color:#ffffff,font-weight:bold
    classDef step     fill:#dbeafe,stroke:#2563eb,color:#1e3a5f
    classDef decision fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef alt      fill:#dcfce7,stroke:#16a34a,color:#14532d

    START(["User opens dashboard"])

    START --> STEP1["Step 1 — Domain Selection\nThree tiles: SME Cash Flow\nRetail Banking · Agri-Banking\nEach shows data date range"]

    STEP1 -->|"Click domain tile"| STEP2["Step 2 — Automatic Forecast\nPOST /api/forecast fires\ndomain=sme_revenue\nhorizon_days=30\n1-2 seconds"]

    STEP2 --> STEP3["Step 3 — Chart Renders\n60 days historical (left)\n30-day forecast + cone (right)\nTrust score badge above chart"]

    STEP3 --> STEP4["Step 4 — Insight Panel\nHeadline (1 sentence)\nRecommendation (1 concrete action)\nNarrative (2-3 sentences)\nData quality badge"]

    STEP4 --> STEP5{"Anomalies\ndetected?"}
    STEP5 -->|"Yes"| ANOMALY_VIEW["Step 5 — Anomaly Alerts\nMarkers on chart at anomaly dates\nList: date · deviation · LLM cause\nClick marker to scroll to entry"]
    STEP5 -->|"No"| STEP6

    ANOMALY_VIEW --> STEP6["Step 6 — Scenario Simulation\nNL text or numeric sliders\n'What if my biggest client\ndelays payment by 30 days?'"]

    STEP6 -->|"Submit scenario"| STEP7["Step 7 — Scenario Results\nDashed overlay on chart\nImpact banner: -£8,400 vs baseline\nUpdated LLM narrative\nReset to Baseline button"]

    STEP7 --> END(["User has a decision-ready\nforecast and scenario analysis"])

    class START,END terminal
    class STEP1,STEP2,STEP3,STEP4,STEP6,STEP7 step
    class STEP5 decision
    class ANOMALY_VIEW alt
```

### 6.3 UI Component Map

```mermaid
graph TB
    classDef header  fill:#1e3a5f,stroke:#1e3a5f,color:#ffffff,font-weight:bold
    classDef chart   fill:#dbeafe,stroke:#2563eb,color:#1e3a5f
    classDef insight fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef anomaly fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef scene   fill:#ede9fe,stroke:#6d28d9,color:#3b0764

    subgraph Page["FinSight Dashboard — Single Page Application"]
        subgraph Header["Header Bar"]
            LOGO["FinSight Logo"]
            DOMAIN_SEL["Domain Selector Tiles\nSME Cash Flow · Retail Banking · Agri-Banking"]
            HORIZON["Horizon Slider  (7 to 90 days)"]
        end

        subgraph ChartArea["Chart Area"]
            TRUST_BADGE["Trust Score Badge\nHIGH · MEDIUM · LOW · CRITICAL"]
            SCENARIO_BANNER["Scenario Impact Banner  (when active)"]
            RECHARTS["Recharts Area Chart\nHistorical actuals — solid line\nETS forecast — colour by trust\nMLP forecast — dashed, toggleable\nMA baseline — thin grey\nLinear trend — dotted\nConfidence cone — opacity fade"]
            BACKTEST["Backtest Metrics Bar\nMAE · RMSE · MAPE  (collapsed by default)"]
        end

        subgraph InsightPanel["Impact Insight Panel"]
            HEADLINE["Headline\nOne-sentence executive summary"]
            RECOMMENDATION["Recommendation\nSpecific action with a number"]
            NARRATIVE["Narrative\n2 to 3 sentences in plain English"]
            DQ_BADGE["Data Quality Badge\nHigh · Medium · Low"]
        end

        subgraph AnomalySection["Anomaly Alerts  (collapsible)"]
            ANOMALY_LIST["Anomaly List\nDate · Direction · Sigma deviation\nLLM-suggested cause and action"]
        end

        subgraph ScenarioPanel["Scenario Simulation Panel"]
            NL_INPUT["Natural Language Input\n'What if sales drop 20%?'"]
            SLIDERS2["Numeric Sliders\nMagnitude % · Payment delay days"]
            RESET_BTN["Reset to Baseline button"]
        end
    end

    class LOGO,DOMAIN_SEL,HORIZON header
    class TRUST_BADGE,SCENARIO_BANNER,RECHARTS,BACKTEST chart
    class HEADLINE,RECOMMENDATION,NARRATIVE,DQ_BADGE insight
    class ANOMALY_LIST anomaly
    class NL_INPUT,SLIDERS2,RESET_BTN scene
```

**Interaction Behaviour:**

| User Action | System Response |
|-------------|-----------------|
| Select domain tile | `POST /api/forecast` fires; chart and insight panel populate in ~1–2 s |
| Adjust horizon slider | Forecast reruns; confidence cone expands visibly |
| Type NL query and submit | LLM parses intent; math engine reruns with scenario; overlay and delta banner appear |
| Use numeric sliders | Bypasses LLM; deterministic; produces identical `SimulationParams` struct |
| Hover chart data point | Tooltip: date · value · bounds · trust score for that day |
| Click anomaly marker | Scrolls to anomaly list entry and highlights row |
| LLM unavailable | Pre-written fallback shown; chart and bounds are unaffected |

---

## 7. Engineering Constraints & Trade-offs

### 7.1 System Constraints

```mermaid
graph TB
    classDef constraint fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d,font-weight:bold
    classDef fix        fill:#dcfce7,stroke:#16a34a,color:#14532d

    subgraph Constraints["Known System Constraints"]
        C1["In-Memory Data Store\nDATASETS dict lost on restart\nCannot be shared across uvicorn workers"]
        C2["Synchronous LLM Calls\n3 to 8 seconds blocking on CPU Ollama\nNo partial render during wait"]
        C3["No Authentication or Multi-tenancy\nuser_id accepted but unauthenticated\nAny client can read any domain"]
        C4["Fixed Seasonality Periods\nconfig.yaml sets 7, 30, 52\nNo auto-detection or validation"]
        C5["Single LLM Provider at Runtime\nNo fallback provider chain\nDown provider fires hardcoded text immediately"]
    end

    F1["Fix: TimescaleDB or InfluxDB\n— no engine layer changes required"]
    F2["Fix: Async LLM call\n+ streaming partial render"]
    F3["Fix: JWT auth\n+ row-level security by user_id"]
    F4["Fix: STL decomposition\nor FFT-based period detection"]
    F5["Fix: Provider waterfall\nOllama > Claude > OpenAI"]

    C1 --> F1
    C2 --> F2
    C3 --> F3
    C4 --> F4
    C5 --> F5

    class C1,C2,C3,C4,C5 constraint
    class F1,F2,F3,F4,F5 fix
```

### 7.2 Edge Cases

| Edge Case | Current Handling | Risk Level |
|-----------|-----------------|------------|
| Series < 2 × `seasonality_period` | ETS drops seasonal component; falls back to trend-only, then naive linear | Medium |
| Fewer than 14 data points | MLP falls back to 7-day MA; Conformal uses global std as q-hat | High |
| Flat / constant series | LR slope=0; trust denominator guarded with `isnan`; defaults to trust=50 | Low |
| Single extreme spike in recent history | ETS may inflate forecast; anomaly detector flags it; rolling window limits contamination | High |
| `scenario_magnitude` > 2.0 | Pydantic caps at 5.0 at API; config advisory at 2.0; no user-visible warning | Medium |
| `payment_delay_days` >= `horizon_days` | Entire window suppressed; recoup spike never appears within visible horizon | Medium |
| Irregular date intervals (gaps) | Dates sorted, passed as-is; ETS treats index as evenly spaced | High |
| NL query with no extractable parameters | `needs_clarification: true`; regex also fails; `SimulationParams` defaults to no-op | Low |
| Concurrent ingest + forecast | Module-level dict; GIL protection; unsafe under uvicorn `--workers > 1` | Medium |

### 7.3 Engineering Trade-offs

```mermaid
flowchart LR
    classDef decision fill:#1e3a5f,stroke:#1e3a5f,color:#ffffff,font-weight:bold
    classDef chosen   fill:#dcfce7,stroke:#16a34a,color:#14532d,font-weight:bold
    classDef reason   fill:#f1f5f9,stroke:#475569,color:#0f172a

    subgraph Decisions["Key Engineering Decisions"]
        D1["ETS + MA + LR\nvs Prophet · LSTM · Transformer"]
        D2["Jackknife+ Conformal Bounds\nvs Gaussian std intervals"]
        D3["In-RAM DataFrame Store\nvs SQLite · PostgreSQL · TimescaleDB"]
        D4["LLM for Narrative Only\nvs LLM-generated forecasts"]
        D5["Post-hoc Scenario Application\nvs Full model retraining per scenario"]
        D6["Hardcoded LLM Fallback\nvs Return 503 if LLM unreachable"]
        D7["Dynamic Trust Scaling\nC = 10000 / std\nvs Fixed scaling constant"]
    end

    D1 -->|"SME datasets are small;\nETS trains in under 100ms;\nProphet takes seconds"| R1["Chosen"]
    D2 -->|"SME cash flow is not Gaussian;\nJackknife+ is distribution-free"| R2["Chosen"]
    D3 -->|"Zero-latency demo reads;\naccepted technical debt"| R3["Chosen"]
    D4 -->|"LLMs hallucinate numbers;\nseparation makes each part auditable"| R4["Chosen"]
    D5 -->|"Instant; directly comparable;\nretraining adds ~500ms per call"| R5["Chosen"]
    D6 -->|"Broken LLM must not break the demo;\nfallbacks are domain-specific"| R6["Chosen"]
    D7 -->|"Fixed C produced low scores on\nagri data and high scores on banking"| R7["Chosen"]

    class D1,D2,D3,D4,D5,D6,D7 decision
    class R1,R2,R3,R4,R5,R6,R7 chosen
```

---

## 8. Scalability & Extensibility

### Scaling the Backend

```mermaid
flowchart TD
    classDef current fill:#1e3a5f,stroke:#1e3a5f,color:#ffffff,font-weight:bold
    classDef path    fill:#dbeafe,stroke:#2563eb,color:#1e3a5f

    CURRENT["Current State — Demo\nIn-RAM pandas DataFrames\nSingle Uvicorn worker\nSynchronous LLM calls"]

    CURRENT -->|"Production path 1"| DB["Persistent Time-Series Database\nTimescaleDB or InfluxDB\nNo engine layer changes required"]
    CURRENT -->|"Production path 2"| ASYNC["Async Task Queue\nCelery + Redis\nParallelise CPU-bound engine calls"]
    CURRENT -->|"Production path 3"| LLM_CACHE["LLM Call Cache\nKeyed on domain · trust band · anomaly count\nReduces p99 latency from 3s to under 100ms"]
    CURRENT -->|"Production path 4"| STREAM["Async LLM Streaming\nChart renders immediately\nNarrative streams in afterwards\nPerceived latency under 500ms"]

    class CURRENT current
    class DB,ASYNC,LLM_CACHE,STREAM path
```

### Adding a New Domain

```mermaid
flowchart LR
    classDef step fill:#dbeafe,stroke:#2563eb,color:#1e3a5f,font-weight:bold
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d,font-weight:bold

    STEP_A["Step 1 — Prepare CSV\ndate column (daily)\nvalue column (float)"]
    STEP_B["Step 2 — Update config.yaml\ndomain_id · seasonality_period\ncurrency · unit"]
    STEP_C["Step 3 — Add Fallback Narrative\nin llm_engine.py\ndomain-specific text"]
    STEP_D["Step 4 — Domain Live\nNo engine code changes\nNo frontend changes"]

    STEP_A --> STEP_B --> STEP_C --> STEP_D

    class STEP_A,STEP_B,STEP_C step
    class STEP_D done
```

> The `IngestRequest` endpoint accepts any domain string, creating an in-memory dataset on first write. Live data sources beyond Yahoo Finance can be connected by extending `live_pipeline.py`.

---

## 9. Risk Register

```mermaid
graph LR
    classDef high   fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d,font-weight:bold
    classDef medium fill:#fef9c3,stroke:#a16207,color:#3d2000,font-weight:bold
    classDef low    fill:#dcfce7,stroke:#16a34a,color:#14532d,font-weight:bold
    classDef header fill:#1e3a5f,stroke:#1e3a5f,color:#ffffff,font-weight:bold

    subgraph Critical["HIGH RISK — Act Now"]
        R1["Trust Score Blind Spot\nAll 3 models equally misled\nProduces false HIGH trust signal"]
        R2["ETS Spike Inflation\nRecent extreme spike biases\nentire forecast horizon"]
        R3["Irregular Date Gaps\nMisaligned seasonality in ETS\nNo user-facing warning"]
    end

    subgraph Watchlist["MEDIUM RISK — Monitor"]
        R4["Scenario Delta Misread\nCumulative delta hides\nday-by-day cash gap severity"]
        R5["Concurrent Ingest Race\nModule-level dict unsafe\nunder uvicorn --workers > 1"]
        R6["Over-Reliance on HIGH Trust\nTrust = model agreement\nnot forecast accuracy"]
        R7["Unrealistic Scenario Inputs\nNo warning shown to user\nif magnitude > 2.0"]
    end

    subgraph Accepted["LOW RISK — Accepted"]
        R8["NL Query Not Parsed\nGraceful no-op; baseline reruns\nUser gets no feedback"]
        R9["Confidence Cone Misread\nUX label Forecast Range\nis intentionally vague"]
        R10["MLP on Small Data\nSilently falls back to MA\nNo user-facing signal"]
    end

    class R1,R2,R3 high
    class R4,R5,R6,R7 medium
    class R8,R9,R10 low
```

| Risk | Description | Mitigation |
|------|-------------|------------|
| **Trust score blind spot** | If all three models are equally misled, CV is low — trust shows HIGH incorrectly | Backtest metrics (MAE, RMSE, MAPE) serve as the sole accuracy signal |
| **Over-reliance on HIGH trust** | Trust=85 means models agree, not that the forecast is accurate | LLM narrative for HIGH trust states "projection, not guarantee" |
| **Irregular date gaps** | ETS treats index as evenly spaced; seasonality becomes misaligned | High-priority fix: validate date regularity on ingest |
| **Scenario delta misread** | Sum delta aggregates uneven days; near-zero delta does not mean low impact | UX improvement: show daily delta timeline alongside cumulative figure |
| **ETS spike inflation** | Recent 10x spike biases entire forecast horizon | Anomaly detector flags it; rolling window limits contamination radius |

---

## 10. Future Roadmap

```mermaid
gantt
    title FinSight — Future Improvements Roadmap
    dateFormat  YYYY-MM-DD

    section High Priority  (Low Effort)
    Validate date regularity on ingest         :crit, p1, 2026-04-15, 0.5d
    Clamp and warn on unrealistic scenarios    :crit, p2, after p1, 0.5d
    Thread lock on DATASETS mutation           :p3, after p2, 0.5d

    section Medium Priority  (1 Day)
    Async LLM call with partial render         :p4, 2026-04-16, 1d
    Add Prophet as optional model              :p5, after p4, 1d

    section High Effort  (2-3 Days)
    Replace in-RAM store with TimescaleDB      :p6, 2026-04-18, 3d
```

| Improvement | Effort | What It Unlocks |
|-------------|--------|-----------------|
| **Validate date regularity on ingest** | 0.5 day | Eliminates highest-risk silent failure: irregular intervals causing misaligned seasonality |
| **Clamp and warn on unrealistic scenario inputs** | 0.5 day | Flags `magnitude > 1.0` or `payment_delay_days >= horizon` before the scenario runs |
| **Thread lock on DATASETS mutation** | 0.5 day | Safe concurrent `POST /api/ingest` and `POST /api/forecast` under uvicorn `--workers > 1` |
| **Async LLM call with partial render** | 1 day | Chart, trust score, and anomaly markers render immediately; narrative streams in; latency drops from ~2 s to under 500 ms |
| **Add Prophet as optional model** | 1 day | Better handling of holidays, missing days, and structural breaks; diversifies trust score |
| **Replace in-RAM store with TimescaleDB** | 2–3 days | Multi-user, multi-instance deployment; persistent data across restarts |

---

## 11. Design Principles Summary

```mermaid
mindmap
  root((FinSight Design Principles))
    Honest Uncertainty
      Conformal prediction bounds
      Distribution-free Jackknife+
      Trust score shown before the chart
      Fading opacity cone for growing uncertainty
    LLM Safety
      LLM never sees raw time-series data
      LLM cannot produce forecast values
      Hardcoded fallback on timeout or error
      Temperature 0.0 with seed 42 for determinism
    Resilience First
      All engines have defined fallback paths
      Application never crashes mid-demo
      Frontend is stateless
      Fallbacks are domain-specific, not generic
    User-Centric Design
      Trust score shown before reading the forecast
      Plain language with no ML jargon
      Dual scenario input via NL and sliders
      Progressive disclosure for analyst features
    Engineering Pragmatism
      Simple interpretable models over black-box ML
      Post-hoc scenarios avoid model retraining
      In-RAM store acknowledged as technical debt
      Short-horizon focus of 7 to 90 days
```

---

> **Document Version:** 1.0
> **Last Updated:** April 2026

*End of Document*
