## D-2640: The visual editors share their parts

Refactoring R12. `visual/editor-parts.tsx` holds Save and Discard, the file's problems, the text and
id fields and the list with Add, Duplicate and Delete; `visual/stage.tsx` holds the 3D canvas of the
figure, model and room previews. A new visual editor uses both.
