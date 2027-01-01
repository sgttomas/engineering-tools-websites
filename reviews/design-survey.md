# Engineering Tools design survey

**Recommendation.** Keep the two sites recognizable at a glance and make the object of each decision unmistakable. On .dev a person chooses a project, tool or building block. On .org a person examines the evidence for a specified claim about a particular edition. The SWBPIPE application and its Open Manual are a useful first test of that distinction.

[Identity study](identity.html) · [Development catalogue](../dev/index.html) · [Public register](../org/index.html) · [Historical verification example](../org/index.html#verification)

## What changed

| Reader’s question | Earlier design | Revised design |
|---|---|---|
| Where am I? | The same stacked sheets on both sites, with a rosette on .org | One ET block in two inks. The domain travels with the wordmark. A label or an explicit record states standing. |
| Can I use this for my problem? | Search by name or a word from the description | Search by activity or synonym. Check the inputs, task and outputs of an editorial entry. Read the version, host and usage limits before leaving. |
| Can I compare several options? | Grid only, hidden categories on small screens | Grid and compact list, visible type and discipline controls, removable criteria, and a return from Saved that restores the search. |
| What does the linked site say about this? | A general link and a special message for one search miss | The reviewed object has its own address. The manual links to the project and the project links to the manual’s candidate details. |
| Who is responsible? | An empty register and a general explanation | A candidate detail shows registration, edition, review and authentication separately. The worked example links to the public evidence and historical test source. |
| What can be printed or cited? | Whole page or modal in isolation | Printable detail with source addresses, separate links for editions and source, and an example that identifies its historical basis. |

These are design decisions made from a comparative reading of public interfaces, product documentation and technical records. The review covers discovery, attribution, version identity, scope, corrections, distinctive appearance and accessibility. It includes direct checks of these local editions at multiple widths. It does not measure other sites’ user success, establish legal trademark availability or confer a professional assessment.

## I · Finding and contributing resources

| First-party reference | What is useful here | Application to Engineering Tools |
|---|---|---|
| [Hugging Face models](https://huggingface.co/models) and [model cards](https://huggingface.co/docs/hub/model-cards) | Task filters and structured statements about intended uses and limits | Index engineering tasks. Link to the owner’s model card and specific revision. Similar tasks do not establish a training relationship. |
| [bio.tools registration](https://biotools.readthedocs.io/en/latest/quickstart_guide.html) | Separates operation, inputs, outputs and related links | Give the engineering task three short, inspectable fields. Label intended behaviour on unfinished software. |
| [MATLAB File Exchange](https://www.mathworks.com/matlabcentral/fileexchange/) | Counts by category, source and workflow | Keep discipline independent of resource type. Show counts under the other active criteria. |
| [NASA Software Catalog](https://software.nasa.gov/) | Technical categories and explicit release restrictions | Show licence and development state together. A publicly readable project may still have usage restrictions. |
| [DOE CODE](https://www.osti.gov/doecode/) | Search by developer, identifier, type and licence | Keep the default search simple. Index maintainers, identifiers and licences in the same field. |
| [AWS Open Data Registry](https://registry.opendata.aws/) | Dataset descriptions identify their individual owners and uses | Put the host and publisher beside each name. Keep third-party files at their sources. |
| [Research Software Directory](https://research-software-directory.org/software/cdk) | Getting started, software, citation and references serve different tasks | Separate the project website, source, manual, issues and evidence. |
| [PyPI · CoolProp](https://pypi.org/project/CoolProp/) and [CRAN · units](https://cran.r-project.org/web/packages/units/index.html) | Versions, system requirements, dependencies, archives and bug reports | Prefer specific release or revision links over an ambiguous download. An issue tracker is labelled Issues. |
| [HEC-RAS](https://www.hec.usace.army.mil/software/hec-ras/) | Splits downloads, documentation, training, known issues and reporting | Make the method and limitations easy to reach from a project detail. |
| [NIST Chemistry WebBook · Water](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7732185&Mask=1) | Physical quantity, units, method, source and conditions travel together | Name the measured or computed quantity, sign and units. Software and individual source-data rights need separate checks. |
| [rOpenSci help wanted](https://ropensci.org/help-wanted/) | Concrete maintainer requests, including non-code work | Reserve a call for contributors for a real request. No invented bounty, activity counter or popularity ranking. |

**Example changed during the survey.** The [Monash dataset card](https://huggingface.co/datasets/Monash-University/monash_tsf) combines a CC BY 4.0 label with research-only language. The illustrative catalogue now uses [Cold Plate CFD](https://huggingface.co/datasets/UARK-NED3/ColdPlate-CFD-2000sims) and links to its [original deposit](https://doi.org/10.5061/dryad.k0p2ngfp5). The public metadata for both sources identifies CC0. This is an example for design testing, subject to individual approval before any listing.

## II · Standing, version and responsibility

| First-party reference | Observation and decision |
|---|---|
| [BIPM KCDB](https://www.bipm.org/en/cipm-mra/kcdb) | A statement of capability and the supporting comparison are distinct objects. Separate the tool, evidence and professional decision. |
| [NIST SRM 1643f certificate](https://tsapps.nist.gov/srmext/certificates/1643f.pdf) | Intended use, uncertainty, traceability, validity and revisions belong near the result. Scope must be visible without opening a policy page. |
| [Zenodo versioning](https://zenodo.org/help/versioning) and [DataCite](https://support.datacite.org/docs/versioning) | A project identity can encompass several releases. Point to the exact source revision used for evidence, separately from current development. |
| [JOSS paper and review](https://joss.theoj.org/papers/10.21105/joss.01686) | The archive, development repository, editor, reviewers and review history each have a distinct role. Never use the project owner as an implied reviewer. |
| [rOpenSci review policies](https://devguide.ropensci.org/softwarereview_policies.html) and [template](https://devguide.ropensci.org/reviewtemplate.html) | Declared relationships, reviewer observations and editorial decisions serve different purposes. Proposed governance should name each role. |
| [W3C WCAG publication](https://www.w3.org/TR/WCAG22/) and [BIPM SI Brochure](https://www.bipm.org/en/publications/si-brochure) | The current publication, older editions, change history and evidence are all reachable. Preserve the address of an examined version. |
| [Crossmark](https://www.crossref.org/services/crossmark/) and [UKAS notices](https://www.ukas.com/customer-area/sanctions/organisations-under-sanction/) | Users need to discover changes after publication. Provide dated notices against the affected scope and retain withdrawals. |
| [CoreTrustSeal requirements](https://www.coretrustseal.org/why-certification/requirements/) | Criteria have editions too. Identify the criteria in force at the time of a decision. |
| [APEGA professional work products](https://www.apega.ca/about-apega/publications/standards-guidelines/authenticating-professional-work-products) | Professional responsibility depends on scope, work product and jurisdiction. The brand carries no authentication. A formal process for software or portions of it remains a governance decision. |

The site has one draft candidate and **zero** admitted editions. A pending candidate, a review in progress, a decision, a signed document and a later notice are different events. The interface reserves places for those distinctions. It does not presume a foundation, professional appointment, general endorsement or approval by a regulator.

## III · SWBPIPE as a methodological precedent

Use the [Open Manual case index](https://swbpipe.org/cases/) to distinguish independent numerical comparisons from prepared inputs, state transitions, failure handling and withdrawn evidence. A count across these categories cannot answer a question about fitness.

| Evidence | Test a reader should be able to make |
|---|---|
| [VI–B2, cantilever](https://swbpipe.org/cases/cantilever-tip-force.html) | Recover the deflection from the stipulated inputs and distinguish the signed root reaction from its magnitude. The direct benchmark does not test desktop entry. |
| [VI–A4, curved bend](https://swbpipe.org/cases/expansion-loop.html) | Separate hand reference, recorded discrepancies and adopted test tolerances. The four cases share one horizontal displacement identity. The vertical displacement need not vary monotonically. |
| [VI–A3, pressure, heat and weight](https://swbpipe.org/cases/restrained-bend-pressure-thermal-weight.html) and [execution record](https://swbpipe.org/evidence/restrained-bend-pressure-thermal-weight-execution.json) | One focused test exercised 79 references in two modes and two document versions, or 316 configurations. The record dates the run and identifies the captured API path. Desktop authoring, native CLI and report export were outside it. |
| [VI–W1, withdrawn pressure case](https://swbpipe.org/cases/thermal-pressure-axial.html) | A comparison can reproduce a wrong physical model. The retired pressure model omitted longitudinal pressure stress. Keep the reason for withdrawal visible. |
| [Rebuild requirements CON-01 and CON-02](https://github.com/sgttomas/SWBPIPE/blob/40e6e03a9c4020eff41e9f675113deb42d827d4f/docs/PRD.md#L794-L864) | Distinguish regression from correctness. For the sensitivity requirement, omitting an effect must shift a checked response by at least 100 times its allowed error. The requirement belongs to this project. It is neither a general acceptance rule nor a report of a pass. |
| [Validation Elsewhere](https://swbpipe.org/validation.html) | Match model assumptions. Compare weight with rigid supports, isolate thermal movement, then introduce pressure, springs, friction and nonlinear states incrementally. Explain differences before proceeding. The responsible engineer decides what applies to the design. |

The interactive VI–A4 example shows the four discrete rows from the [public hand reference](https://github.com/sgttomas/SWBPIPE/blob/3cd73021dcada064ecab358c4c92e3f79c9e8240/validation/hand_calcs/mechanics/expansion_loop_curved_bend_thermal.md#expected-values). It labels the historical tolerances from the [implemented benchmark](https://github.com/sgttomas/SWBPIPE/blob/3cd73021dcada064ecab358c4c92e3f79c9e8240/validation/benchmarks/mechanics/src/lib.rs#L3144-L3244). It does not substitute the historical hand note’s proposed tolerances for those in the implementation, or apply either to the rebuild.

For the website check, [check_bend.py](../tools/check_bend.py) integrates the three unit-load fields over the two legs and quarter circle using composite Simpson quadrature. It solves for the reactions at B, checks A by equilibrium and computes tangent movement by virtual work. The largest relative difference from the 16 tabulated values is 3.3 × 10⁻¹⁰ to two significant figures. Horizontal motion at T₂ is −7.200 mm for all four factors. This is an arithmetic reproduction of the hand model, using the same physical assumptions. It does not execute SWBPIPE or validate a product. The separate 12 kN support exercise is an original statics illustration with invented inputs.

## IV · Identity and use

| First-party reference | Design decision |
|---|---|
| [Historic American Engineering Record drawing guidance](https://www.nps.gov/subjects/heritagedocumentation/upload/HAER-Guidelines-Measured-Drawings_508.pdf) | Drawings should explain relationships. Replace anonymous callouts with a labelled handwheel, stem and flange. Preserve the bridge span and both banks in the phone crop. |
| [IBM icon design](https://www.ibm.com/design/language/iconography/ui-icons/design/) and [NASA brand guidelines](https://www.nasa.gov/nasa-brand-center/brand-guidelines/) | Check optical weight, size and clear space. The ET block replaces generic stacked sheets and a seal-like ornament. The block can be reversed in one ink. No official insignia were used. |
| [Canada.ca content](https://www.canada.ca/en/treasury-board-secretariat/services/government-communications/canada-content-style-guide.html) and [GOV.UK typography](https://design-system.service.gov.uk/styles/type-scale/) | Lead with the work someone can do and retain the necessary engineering terms. Keep running text legible when the composition narrows. |
| [USWDS search](https://designsystem.digital.gov/components/search/), [MoJ filter](https://design-patterns.service.justice.gov.uk/components/filter/) and [Carbon filtering](https://carbondesignsystem.com/patterns/filtering/) | Preserve terms, expose the active constraints and make them individually removable. Use immediate filtering in this small catalogue. |
| [W3C modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [keyboard shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html), [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) and [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | Give dialogs names and initial focus, announce concise counts, avoid a global single-letter shortcut, and provide larger buttons for touch. |
| [GOV.UK skip links](https://design-system.service.gov.uk/components/skip-link/) and [MDN printing](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing) | Offer a direct path to the data and a print treatment for the open detail. |

Three directions were drawn at multiple sizes. A flat monogram was compact but lost the relationship to the drawings. The stacked symbol was familiar but interchangeable. The chosen ET block uses two lettered faces and a bored top. Use blue with DM Sans and IBM Plex Mono for development, and evergreen with Newsreader and DM Sans for the register. Use amber points on the blueprint and brass headings on paper. Keep status in readable words. No badge, colour or icon substitutes for a decision.

## Follow-up boundaries

Before public operation, test discovery and the interpretation of candidate status with actual contributors and reviewers. Agree on professional onboarding, decision authority, jurisdiction, criteria editions and correction procedure. Member signup and reviewer invitations are distinct from the per-listing email workflow. No account or submission was made in this design pass.

## Checks on the draft

- Exercised the two local roots, the three-entry draft, the eight-entry demonstration and the paired preview. Tested the search, removable filters, saved context, compact view, draft listing, local index, manual candidate, method and case links.
- Checked layouts at widths from 320 to 1600 CSS pixels. The phone view gives type and discipline their own selectors and suppresses the smallest drawing annotations.
- Ran automated accessibility checks on both homepages, application detail, candidate detail and the two calculations. The inline status link needed an underline. The subsequent checks found no violations in the tested rules. A full manual accessibility audit is still outstanding.
- Reproduced the VI–A4 reference display values independently of the application. The current SWBPIPE solver was not executed. No professional finding was made.
- Checked all 53 external references in this survey for HTTP availability. Link availability does not establish the rights or applicability of the referenced material.
