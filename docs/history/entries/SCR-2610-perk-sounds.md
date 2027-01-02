## SCR-2610: Perks have their own sounds

Enabling, disabling, equipping and unequipping a perk each play a sound of their own (human
feedback 53). They are interface sounds (`perk-enable`, `perk-disable`, `perk-equip`,
`perk-unequip`), made by `tools/make-sounds.mjs`, at the effects volume of Settings. "+ All" plays
the enable sound once and "- All" the disable sound once.
