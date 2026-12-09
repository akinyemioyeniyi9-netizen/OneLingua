# Global Curriculum Production and Validation Architecture
Approved in chat, 9 December 2026. All 20 target languages, 140 master language/level slots, 380 directed pairs and 2,660 pair/level acceptance tracks remain mandatory. No release-scope reduction. Do not count repeated translations as independent validation.

## Implemented
- Shared target-language master and version-matched directed localisation records; compose only exact matching target, level, version and complete item IDs. No fallback language.
- Individual descriptor, reference, rights, context, modality, practice/assessment/novel-transfer task and accessible local teaching/feedback fields. Missing content remains a gap, not synthetic completion.
- Source-specific target-language research leads based on Council of Europe RLD directory: seven of the initial languages listed (English, French, Spanish, German, Portuguese, Italian, Turkish); coverage and rights not yet verified. Other language research remains open. No equivalence or licence asserted.
- Existing 20 starter masters and 380 localised Pre-A1 draft lessons now compose through shared model; original UI practice unchanged, no educational credit. French Pre-A1/A1 candidate retained; not migrated into full reviewed masters. 120 master slots have no starter master; French A1 has separate draft content, no verified completed tracks.
- Server-owned production gate requires previous structural and individual descriptor audit, complete master and localisation content, distinct assessment and transfer stimuli, exact runtime task bindings, matching descriptor/assessment links, and scoped SHA-256 digest over course/content/inventory/evidence. Current assessed runtime text only; unvalidated audio, audiovisual, interaction, mediation and speech cannot pass by adding a text activity. Synthetic tests only; no production activation.
- Read-only gap audit: `pnpm curriculum:audit` outputs JSON; `pnpm curriculum:audit --require-complete` exits nonzero while global completion fails. No network or dependencies. The command currently audits starter records; expanded French and future masters require ingestion, the full official inventory and actual trusted review repository. No authoring automation or persistent review UI beyond existing restricted fixtures claimed.

## Work remaining
Obtain official machine-readable descriptor source and reconcile all individual identifiers. Council of Europe searchable direct resource https://rm.coe.int/cefr-descriptors-2020-/16809ed2c7 was inaccessible through current web retrieval. Retain earlier 16 candidate locators without claiming exhaustive reconciliation. Permission request draft below; it has NOT been submitted. Do not publish protected descriptors, translations, or source material without applicable permission. Original teaching content may be authored separately. Research sources and licensing for each target variety, then author every applicable competency at every level, compose and review every instruction pair; validate real runtime and assessment, device/audio/offline/accessibility, rights and COST-01. No paid resource authorised; seek no-fee permissions, volunteers or institutional support without assuming acceptance.

## Permission request text (not sent)
Subject: Request for CEFR Companion Volume descriptor permissions and machine-readable source for OneLingua

Dear Council of Europe Publications and Visual Identity Division,

OneLingua is being developed as a free multilingual language-learning platform for web, iOS and Android. We request guidance on a machine-readable authoritative inventory of the 2020 CEFR Companion Volume illustrative descriptors, including levels, scales and sublevels, for curriculum mapping and reconciliation. We also request non-exclusive permission, without fees if possible, for digital reproduction and translation of the necessary descriptor material into the platform's supported instructional languages, including offline access, subject to your attribution and licensing conditions. Our intended use is free educational access, without subscriptions, advertising or paid learning features. Original lesson content will be separately authored, and we will not imply Council of Europe endorsement or certification.

Please advise which version, format, permissions, attribution and restrictions apply, and whether public repository distribution of source material is permitted. We will keep source text out of the public repository unless expressly permitted. We can provide scope and applicant information through your official request procedure.

Kind regards,
OneLingua project team

Official form: https://www.coe.int/en/web/forms/shared/-/form/183010022
Rights: https://www.coe.int/en/web/portal/copyright-licensing-permissions
RLD directory: https://www.coe.int/en/web/common-european-framework-reference-languages/reference-level-descriptions-rlds-developed-so-far

Sponsor must supply applicant details and submit or authorise a suitable interactive submission path; no permission received and no fee commitment. No external message has been sent.

## Acceptance
Engineering architecture alone is not curriculum completion. 0/2,660 verified complete; 381 have some draft content. All earlier release gates retained. No new PR, no paid service, no deployment. Exact-head CI required before claiming engineering pass.

### Local authoring import
`pnpm curriculum:audit --template` emits an existing partial draft as a JSON authoring example. `pnpm curriculum:audit --input /path/to/private-authoring.json` audits every master slot and directed track against locally supplied master/localisation/inventory records, rejects duplicate slot records and reports missing content, scope and mapping issues. Imported files are not trusted review records; neither a structurally complete import nor a matching digest by itself clears release. The global `--require-complete` mode deliberately remains nonzero until a trusted release registry is integrated. No automatic translation, descriptor reproduction, or network submission occurs.

## SYN-005 and Council of Europe submission
Sponsor approved standalone supplementary PDF resources in addition to primary interactive learning and interactive offline packs. Request received by Council of Europe 9 December 2026; reference not displayed and permission pending. No descriptor reproduction authorised by receipt. All governing ONE-001–007 amended in Drive. New A1 original draft request phrases (six per language; 120 strings, 2,280 pair examples) compose through the shared master/localisation model. 40 draft master slots, 760 Pre-A1/A1 pair-level tracks with some authored material; zero verified complete. Restricted PDF generation via existing Playwright Chromium for phrase guides, workbooks and separate answer keys; no production service. Local-only authenticated download checks exact source HTML and file SHA-256, size, type and version, no learner data or public assets. CLI can generate for any existing Pre-A1/A1 starter pair. CI explicitly installs Noto fonts and Poppler as free engineering tools with licence evidence; verify tagged PDF/text/answer separation, representative script renders and negative hosted gate. Actual visual inspection, PDF accessibility/UA conformance, all other resource types, complete content, rights, production distribution and review remain open. No standalone PDF is approved for public release.

## Detailed foundations PDFs
French-through-English existing 20-lesson draft provides eight more supplementary categories at Pre-A1/A1: coursebook extract, vocabulary, grammar, phonetics, reading practice, revision, uncalibrated practice assessment, separate foundations answer key. Source is the same existing DRAFT_ITEMS used by the local interactive course, not a new independent textbook and not the fully migrated shared master. Other pair-level content is insufficient for these categories, so unavailable rather than a placeholder. The previous 12 sample PDFs passed tag/extraction/answer separation; two rendered script samples inspected. No PDF/UA conformance or public resource claim. The Council of Europe permission request remains pending; authoritative individual inventory not available. New exact-head validation pending.

A2 reading increment adds 40 original target-language passages across 20 languages, two factual questions and model responses per language, composed into 760 guided reading activities across 380 directed A2 tracks. Localised translation/model answer is revealed only on request; no assessment credit. A2 reading collections and separate answer keys reuse the same composed records. Full A2 and higher-level coverage, language review, rights and reference inventory remain open.
