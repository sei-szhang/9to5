## SCR-1913: items to take and keep, with no task

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 04 (setup), 05 §4, §7
- **Change:** the setup gains optional `keptItems` (`id`, `key` of an object binding, `label`,
  `imageId?`, `scenarios?`). Using the object takes the item for the rest of the run; the Inventory
  lists it. A task no longer has to own an item.
- **Reason:** human, 2026-12-26: future scenarios need keys, badges and the like.
- **Impact:** setup schema, run state, inventory, overhead marks. Full World Test has a spare key.
  Nothing is unlocked by holding one.
