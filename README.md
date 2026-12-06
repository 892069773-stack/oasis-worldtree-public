# 🌿 绿洲工区 · 世界树 (Oasis Studio · World Tree) — `v33.9` Public Desensitized Edition

> **100% Standalone Warm-Storybook 2.5D Virtual Workspace, AI-First Skill Gardens & Organization Climate Showcase (`Zero PII` · `CN / EN / JA` Trilingual)**

[![Version](https://img.shields.io/badge/version-v33.9-10b981)](https://github.com/892069773-stack/oasis-worldtree-public)
[![Live Demo](https://img.shields.io/badge/Surge_Live_Demo-Online-f59e0b)](https://oasis-worldtree.surge.sh)
[![Privacy](https://img.shields.io/badge/Data_Desensitization-100%25_Verified_Zero_PII-3b82f6)](#privacy--desensitization-architecture)

---

## 🌐 Live Interactive Deployments & Version Snapshots

| Edition | Live Static Showcase (Surge CDN) | GitHub Source Snapshot |
| :--- | :--- | :--- |
| **`v33.9` Latest** | [https://oasis-worldtree.surge.sh](https://oasis-worldtree.surge.sh) | [`tree/main`](https://github.com/892069773-stack/oasis-worldtree-public) · [`tag/v33.9`](https://github.com/892069773-stack/oasis-worldtree-public/releases/tag/v33.9) |
| **`v33.6` Milestone** | [https://oasis-worldtree.surge.sh](https://oasis-worldtree.surge.sh) | [`tag/v33.6`](https://github.com/892069773-stack/oasis-worldtree-public/releases/tag/v33.6) |
| **`v32.6` Baseline** | [https://oasis-worldtree-v32.surge.sh](https://oasis-worldtree-v32.surge.sh) | [`tag/v32.6-baseline`](https://github.com/892069773-stack/oasis-worldtree-public/releases/tag/v32.6-baseline) |

---

## ✨ Core Highlights (`v33.9` Latest)

### 🆕 v34.0 — Art & Backend Upgrade
- **7 unique hand-painted Skill Gardens**: every Skill Plaza archway now leads to its own garden (SynClub crystal greenhouse, Gravity floating moon observatory, MediaGo Mediterranean riad, InApp Santorini cliff terrace, Facemoji rose & macaron fairytale, Simeji autumn maple shrine, Voiskey moonlit wisteria conservatory). The CN/US/SG/JP toggle becomes a living atmosphere grade with themed particles, and plot frames take on each garden's material.
- **Starlight Royal Treasury repaint** + redesigned redemption cards (fixes the unreadable “立即兑换” button).
- **Lazy map loading**: first paint fetches 1–2 maps instead of all 48 (~20 MB → ~1.2 MB).
- **Oasis Edge backend** (`server/oasis_edge_server.py`, zero dependencies): gzip + immutable caching for static assets and a guarded server-side **Volcano Engine Ark (Doubao)** proxy so NPCs chat with real AI while the API key never reaches the browser. Run: `VOLC_ARK_API_KEY=... python3 server/oasis_edge_server.py`.
- **Tests**: `python3 -m pytest -q tests` (backend unit tests + headless-Chrome E2E).

- **🌾 Redesigned 7-Archway Skill Garden Plaza & 4 Orthographic Country Gardens**:
  - Brand-new hand-painted horseshoe Skill Garden Plaza featuring 7 distinct themed archways (`SynClub` / `Gravity` / `MediaGo` / `InApp` / `Facemoji` / `Simeji` / `Voiskey`) leading into 4 strictly orthographic 2.5D country gardens (`CN` / `US` / `SG` / `JP`) with 16 aligned skill plots (`P-01..P-16`), AI semantic dedup, and friendly zero-loss pet visits.
- **👑 Full-Bleed Rectangular Royal Starlight Treasury Hall (`palace`)**:
  - Redesigned edge-to-edge orthogonal marble hall with zero dark corner voids, default panoramic view showcasing all 3 stations (Swag Counter, Legendary Outfits & Spirit Swords, Pet Contract Vault), and crisp rectangular collision bounds.
- **🤝 Smooth Multiplayer LiveCoop, Friends & Enter-to-Send Chat**:
  - Full outfit & custom mix-and-match sync across peers, smooth damped movement interpolation, cloud friend request/accept/private chat with universal `Enter`-to-send (IME-safe), permanent floating yellow heart (`💛`) above mutual friends on every map, and non-clipping scrollable Friends popover.
- **🔮 Search-Grounded AI 16×16 Pixel Pet Forge & Direct SSR Gacha**:
  - Real-time encyclopedia grounding + Chain-of-Thought character anchoring accurately forges iconic characters (`宇智波带土`, `阿尼娅`, `灭霸`, etc.) with persistent multi-pet roster history; Gacha hall offers direct 5★ SSR outfit & 6 SSR pet pulls with instant one-click equip (`立即穿上这件穿搭`).
- **🌳 Anonymous World Tree & Emotional Safety**:
  - 3 ecological climate states (Lush / Scorched / Frozen), AI sentiment-preserving polish, self-delete for own posts/replies, 1-like-per-user toggle, instant `+5✨` reply reward, and `<7` headcount fog privacy protection (`雾中保护`).
- **🌸 4 Panoramic Country Courtyards & 52 Cultural Cameos**:
  - Interactive `CN` / `JP` / `SG` / `US` courtyards with 52 cultural cameos featuring unique ultimate VFX & SFX, 14 adaptive BGM tracks with auto-heal switching, Polaroid high-like wall, and full `中文 / English / 日本語` trilingual HUD.

---

## 🛡️ Privacy & Desensitization Architecture

This public repository is a **strictly desensitized standalone export**:
1. **Zero Internal Identifiers**: All corporate intranet domains, internal SSO/gateway endpoints, internal IM names, employee PII, and real organization metadata have been completely removed and verified via automated regex auditing (`0` hits).
2. **100% Mock Roster (`config/org_roster.mock.json`)**: Uses purely synthetic department & sub-team structures (`MOCK-0001` / `@example.invalid`) to demonstrate `<7` headcount fog privacy protection.
3. **100% Standalone Static Execution**: Runs directly on **Surge (`surge.sh`)**, **GitHub Pages**, or any static file server (`python3 -m http.server 8080`) with Public Demo Infinite Starlight (`∞`) and deterministic local fallback—zero external backend required.

---

## 🚀 Quick Start (Local Preview)

```bash
# Zero-dependency static preview
python3 -m http.server 8080
# Open http://127.0.0.1:8080
```
