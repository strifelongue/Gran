![Gran](brand/banner.png)

[Русский](README.md) · English

# Gran — turn assemblies into drawings

Cut through a model, pull an assembly apart and link callouts to a parts list. Export drawings to PDF, SVG or DXF. Gran runs locally on Windows 10 and 11 x64.

## Download for Windows x64

| Package | GitHub | GitVerse |
| --- | --- | --- |
| Install Gran | [Setup](https://github.com/strifelongue/Gran/releases/download/v0.1.2/Gran-0.1.2-Setup-x64.exe) | [Setup](https://gitverse.ru/api/repos/strifelongue/Gran/raw/branch/downloads/v0.1.2/Gran-0.1.2-Setup-x64.exe) |
| Run from a folder | [Portable](https://github.com/strifelongue/Gran/releases/download/v0.1.2/Gran-0.1.2-windows-x64.zip) | [Portable ZIP](https://gitverse.ru/api/repos/strifelongue/Gran/raw/branch/downloads/v0.1.2/Gran-0.1.2-windows-x64.zip) |

Choose **Setup-x64** for installation or extract **windows-x64.zip** to run from a folder. To switch to English, open **Настройки → Оформление → Язык / Language**, choose **English** and click **Сохранить**.

## New in this release · One assembly, several viewpoints

[![K-01 sheet 2 of 3 with a linked 5.7× view of the flywheel and shaft support](brand/agent.png)](brand/agent.png)

Gran built this sheet from the [K‑01 assembly](examples/K-01.obj) through MCP. Move the frame on the overview to change what the enlarged view shows. The views, leaders and captions remain editable.

1. Choose **AI → Create documentation with AI**, select a model and open your assembly. For DWG, choose 2D or 3D.
2. Choose **Presentation** and multiple details. Leave camera comparison enabled. For vision models you can also share sheet snapshots.
3. Check labels marked with an asterisk. Gran inferred these names from shape. Adjust the callouts and save your project.

> Show the support, the flywheel connection and the cylinder mount from different angles. Put each detail on its own sheet and place the parts list at the end.

Use LM Studio, Ollama or llama.cpp locally. You can also exchange prompts and JSON replies manually with an external chat. Hosted providers require consent before Gran sends project data. [Assistant and MCP setup →](MCP.md)

## Layers and blocks across sheets

- Assign line colour, weight and pattern by layer. Hide or lock layers across a project.
- Reuse blocks containing geometry, text, dimensions, leaders and hatches.
- Break a 2D view into editable drawing objects. Recognised dynamic blocks support grips and visibility states. Complex DWG dependencies can differ from the original.
- Breaking a 3D view leaves a flat projection. Keep the original view if you still need sections.

## Edit linework on the sheet

- **Trim a hatch.** Draw a line across the entire area, select **Trim** and click inside the part to remove. Click directly on the line to trim the line itself.
- **Refine an imported outline.** Extend, fillet, offset and mirror vector paths without tracing them first. Raster images remain intact.
- **Keep drawing.** Esc ends the command and leaves the toolbar open. Drawing aids follow you between the model and the sheet.
- **Find your files.** Right-click a project tab or a recent file to open its folder.

## Explore the K‑01 assembly

[Open the K‑01 sample project](examples/K-01.gran) · [Release notes](CHANGELOG.md)

![K‑01 · Illustrative assembly animation](brand/k01.gif)

## Section views and hatching

[![Moving a cutting plane in the K‑01 assembly](brand/section.png)](brand/section.png)

Drag a cutting line on the original view. Release it to update the section, hatch and callouts for visible parts. Double-click an arrow to enter an exact position. Neighboring parts use different hatch angles. You can also import PAT files.

## Try a 34-part assembly

[![Automatically generated exploded view](brand/automatic.png)](brand/automatic.png)

1. Open [K-01.obj](examples/K-01.obj). Rotate the assembly and choose a projection.
2. Place the view on a drawing sheet. Enable the parts list and use position numbers for callouts.
3. Create an exploded view. Adjust spacing or drag parts together with their labels.
4. Save the editable project and export the sheet as PDF, SVG or DXF.

[![View selection](brand/import.png)](brand/import.png)

## From the drawing board

| [![Detail symbols](brand/parts.png)](brand/parts.png) | [![Project cover](brand/title-spds.png)](brand/title-spds.png) |
| --- | --- |
| Surface finish, datums and tolerances | Editable project cover |

- **Align text** by dragging a label near the horizontal or vertical center of another label. Hold Shift to bypass snapping.
- **Create section** during import, or select a view and choose **Section** on the sheet. Toggle model axes, drag the colored handles or enter coordinates. Flip the arrow to keep the opposite side. The sheet command adds a separate view. Older projects with only flat geometry support **2D crop**. Storing 3D geometry increases project size.
- Rotate with the left mouse button or choose a preset. Scroll to zoom, hold the wheel to pan or use **Pan**. **Fit** recenters the preview. Only the orientation carries over to the new view.
- Double-click a section arrow or its heading to edit the linked section ID, heading, color and spacing. Use `{A}–{A}` in a custom heading to follow the current ID. Reversing the arrows edits the symbol only. Choose the retained side when creating the section.
- Drag the cutting line or arrow on the source view and release to rebuild the section, hatch and leaders. Esc cancels a drag. Double-click to enter a coordinate in model units or set depth for a plane parallel to the sheet. **Rebuild section** also refreshes older linked sections when the source 3D geometry is available. Check dimensions after moving a plane, especially if reference edges disappear.
- Drag the heading separately. Its X and Y offsets are sheet millimeters to the right and down.
- A section inherits leaders for visible components. Surface symbols require a visible anchor point. Dimensions stay on the original view.
- **Hatch cut faces** uses different angles on adjacent bodies and leaves holes clear. Turn it off to apply your own pattern.
- **SSD** (Structural Steel Detailing) adds welds, fasteners, holes, part marks and rows. Place dimensions, labels, symbols or hatches repeatedly until you press Esc or switch tools.
- **Hatch** a closed region by selecting a pattern and clicking inside the boundary. Set scale, angle, line weight and color or import line patterns from PAT files. Hatch definitions travel with the project. DXF exports hatch strokes as line segments.
- **Sheet templates** — choose Standard or Custom for ESKD and SPDS, or Standard · ISO for an English title block. The ISO-inspired template uses a 180 mm title block. Check project requirements before issuing drawings. It uses the SPDS parts list by default.
- **Local automation** — choose **AI** on the model or drawing toolbar to [chat with a local model or generate a drawing](MCP.md). Place views, dimension drawings, generate bills of materials, check sheets and undo edits. An optional MCP server for external agents requires Node.js.

## Switch languages

Open **Настройки → Оформление → Язык / Language**, choose **English** and click **Сохранить**. Project text and part names stay in the original language. Some technical messages are still in Russian.

[Build instructions](SOURCES.md) · [License](LICENSE) · [Third-party notices](THIRD-PARTY-NOTICES.txt)