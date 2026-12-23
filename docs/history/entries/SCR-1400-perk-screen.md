## SCR-1400: Perk screen with icons, an EP cap and equipping on Customize only

- Date / milestone: 2026-12-23, feedback
- Status: implemented-pending-spec (docs/spec/05 and 06 updated)
- Spec sections affected: 05 Perks and EP bank, 06 main menu and start popup
- Change: The tree shows large icons with names; descriptions of the pressed perk in a box under the scrolling
  tree. One button
  enables (+) or disables (−) a perk, with "+ All" and "- All"; equipping is a checkbox. The start popup only
  shows the three equipped perks. A help page explains perks. The EP pool, spent and unspent, is
  capped at the price of every offered perk. Perk names are title case; the locked tooltip reads
  "Unlocks with perk: X". Test: Perks pays the cap with its one task.
- Reason: Human feedback: too wordy, and EP is a closed system.
- Wording (human feedback the same day): perks are enabled or disabled, equipped or unequipped; the
  screen, help page, tooltips and docs no longer say buy, sell, own or refund.
- Impact on other modules / phases: none on data formats. A saved pool above the cap is brought
  down when shown or added to.
