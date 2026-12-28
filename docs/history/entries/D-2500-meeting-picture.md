## D-2500: One meeting picture per world, named by the schedule bank

The schedule bank has an optional `meetingImageId`, a picture of its image bank, shown for every
meeting of the world. Pictures of built worlds are drawn by `tools/worlds/meeting-art.mjs` from the
world's room and people; hand-written worlds get theirs from `tools/worlds/meeting-extras.mjs`.
Speakers need no new field: a `dialogue` speaker is matched to an NPC by name. A speaker who is no
NPC (a visitor) is shown with a plain portrait. The noir studio gave two shapes one gradient name at
times, which painted faces like shirts; names are now counted.
