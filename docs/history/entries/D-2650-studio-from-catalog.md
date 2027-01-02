## D-2650: The Studio's list is made at build time in the hosted version

A world's pack names its sounds, but downloading it brings its models and pictures too, and the
Studio would fetch every world. So the build puts each world's sound list and file addresses in the
catalog (`catalog-entry.ts`), and the Studio reads that. Rows show no length or size there: measuring
a clip loads its file. The player shows the length once a sound plays.
