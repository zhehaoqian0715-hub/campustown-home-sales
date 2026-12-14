# Agent log

## 2026-11-19: Part 1 setup and Campus Comps website

- **Asked:** “- **晚上 11:59 · ACCY 593 网站项目 Part 1 – Setup**：在 Canvas 的 **Text Entry** 交两个链接：**公开 GitHub 仓库**和**可公开访问的网站**。仓库须有至少一次你自己的 commit，并在 About 栏放上网站链接。[作业入口](https://canvas.illinois.edu/courses/74173/assignments/1799408)。按要求完成”
- **Agent:** OpenAI Codex, using local files, Python, Git and browser tools.
- **Agent produced:** A personal public repository created from the course starter template, a reproducible city-summary script, a responsive website with state selection, city sorting, city detail panels, a data table and CSV export. The site uses the specified dataset. The agent read AGENTS.md and docs/data_description_sheet.md before analysis and chose the documented $10,000–$5,000,000 inclusive sale-price rule.
- **Checks run by the agent:** Compared the CSV summaries against the supplied SQLite database for every city's included count, median sale price and median days on market. Checked that listing IDs are unique and city counts reconcile to the overall retained count. Tested state selection, sorting and the Urbana detail panel in the browser, and inspected the mobile layout. Checked that the five original dataset files were unchanged.
- **An error and its correction:** The first file-writing patch tried to delete and add index.html in one patch. The tool rejected it before changing the files. The agent separated those operations, reran the patch, and verified the actual page in a browser. No data or website values were affected by this setup error.
- **Publication troubleshooting:** The first site deployment uploaded a github-pages artifact, but the immediately following deployment step reported that it could not find that artifact. The agent separated packaging and deployment into dependent jobs so publication starts after the packaging job finishes. The same change made the stylesheet readable without altering its CSS rules. The browser's downloaded Illinois city-summary CSV was independently checked against the derived data.
- **Publication:** Uses the course template's GitHub Pages workflow with the job separation above. The repository About website field contains the public site URL. Final publication and Canvas submission checks are recorded in this chat.

## 2026-12-03: Part 2 implementation and verification

- **Asked:** Continue the Part 1 site through the Canvas project requirements. Verify all ten answers and the interactive behavior. Use the selected Market Journal mockup, Albers Foundation's editorial spacing, Jack & Jill's short entrance, and Apple Design's responsive interaction principles.
- **Agent:** OpenAI Codex, local desktop. Image generation in the same chat was used for visual exploration.
- **Workflow:** Read the Canvas rubric and data description. Pack the closed-sales records without changing the original dataset. Separate the question calculations from rendering. Design rounds add the editorial layout, improve the entrance and shareable controls, and refine transitions and reset behavior.
- **Verification:** Compare Q1–Q6 across all cities and campuses and Q7–Q10 under 280 settings against an independent Python calculation on the original CSV. Also check five explorer combinations and browser controls, including incomplete date pairs and inclusive price boundaries.
- **Browser issue caught:** A button named `reset` shadowed the form's built-in reset method. Separately, the global press animation moved the map pin from under the pointer. Renaming the button and keeping the map pin anchored resolved these issues.
- **Sources:** [Market Journal visual direction](README.md), [Albers Foundation](https://www.albersfoundation.org/), [Jack & Jill](https://www.jackandjill.ai/), and [Apple Design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md) informed design and motion. The map uses [World GeoJSON](https://github.com/johan/world.geo.json).

## 2026-12-14 · Final review

- **Direction.** Keep the original Market Journal design, verify the current assignment and refine the published site. The student confirmed the preference for using Codex for interactive work and independent pandas or SQL checks for the figures.
- **Tools.** OpenAI Codex ran locally in the desktop app. The session records list GPT-6.1 Sol for Part 1, GPT-6.2 Sol for the original Part 2 build, and GPT-6.3 Astra for the final review. Impeccable supplied responsive-design guidance.
- **Analysis.** The browser records were checked against the SQLite release. An independent CSV calculation checked Q1–Q6 and the missing-date comparison, 493 settings for Q7–Q10, and 10 explorer settings. The UIUC budget check included sales at exactly $400,000. A separate all-price count checked Ann Arbor's 2025 monthly series.
- **Interface.** A slope chart now connects the two ranking columns in Q3. Q7 and Q8 show sample sizes beside the bars. The explorer updates a distribution of sale prices when visitors change the map selection or other filters. At phone widths, dense financial tables show each value alongside its label. Testing included theme changes, keyboard input, shareable filters, slider synchronization, sorting and narrow screens.
