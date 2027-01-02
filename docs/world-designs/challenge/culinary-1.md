# Culinary 1: design

- **Status:** built (SCR-1930).
- **Class:** Challenge. It plays as [Challenge worlds](challenge-worlds.md) describes, with the
  [shape of a trivia path](challenge-worlds.md#the-shape-of-a-trivia-path).
- **Folder:** `content/challenge/culinary-1/`
- **Description in the game:** "Four halls of food and drink questions around one crossroads."
- **Scenarios:** Three Lives and Sudden Death, 30 seconds a question.

## The idea

A cooking school with a hall each for dishes, what goes into them, how they are made and what is
poured beside them.

## Paths

| Side  | Subject               | Rooms, in order                                        | Keepsake               |
| ----- | --------------------- | ------------------------------------------------------ | ---------------------- |
| North | Name That Dish        | The Tasting Counter, The Dining Room, The Chef's Table | A little silver cloche |
| East  | Ingredients           | The Pantry, The Market Stall, The Cold Store           | A jar of spice         |
| South | Cooking Techniques    | The Prep Station, The Hot Line, The Pastry Lab         | A balloon whisk        |
| West  | Cocktails & Mocktails | The Juice Bar, The Shaker Room, The Top Shelf          | A paper drink umbrella |

Each table below says what each NPC asks about.

Behind each third room is a trophy room with the keepsake and the trophy: The Chef's Pass
(north), The Golden Larder (east), The Cake Stand (south) and The Toasting Room (west).

### Name That Dish

Set tables, menus and a serving counter. Each clue describes a dish's parts, look or origin.

| Room                | NPC 1                                | NPC 2                        | NPC 3                                    |
| ------------------- | ------------------------------------ | ---------------------------- | ---------------------------------------- |
| The Tasting Counter | Breakfast and street food            | Soups and stews              | Desserts and pastry                      |
| The Dining Room     | Dishes of Europe                     | Dishes of Asia               | Dishes of the Americas                   |
| The Chef's Table    | Dishes of Africa and the Middle East | Fast food and diner classics | **Master:** A dish from its method alone |

### Ingredients

Shelves, crates and a market awning.

| Room             | NPC 1                     | NPC 2              | NPC 3                                               |
| ---------------- | ------------------------- | ------------------ | --------------------------------------------------- |
| The Pantry       | Fruit and vegetables      | Herbs and spices   | Dairy and eggs                                      |
| The Market Stall | Grains, beans and pasta   | Cuts of meat       | Fish and shellfish                                  |
| The Cold Store   | Oils, vinegars and sauces | Baking ingredients | **Master:** Which plant or animal a food comes from |

### Cooking Techniques

Ranges, ovens and steel counters.

| Room             | NPC 1               | NPC 2                     | NPC 3                                   |
| ---------------- | ------------------- | ------------------------- | --------------------------------------- |
| The Prep Station | Knife cuts          | Cooking in a pan          | Cooking in water and steam              |
| The Hot Line     | Roasting and baking | Grilling and smoking      | Making sauces                           |
| The Pastry Lab   | Doughs and batters  | Preserving and fermenting | **Master:** The science of why it works |

### Cocktails & Mocktails

A long bar, a fruit stand and shelves of unlabeled bottles.

| Room            | NPC 1                          | NPC 2                                   | NPC 3                                      |
| --------------- | ------------------------------ | --------------------------------------- | ------------------------------------------ |
| The Juice Bar   | Mocktails                      | Glasses and garnishes                   | Bar tools                                  |
| The Shaker Room | Shaking, stirring and layering | Tropical drinks                         | Classic cocktails from their ingredients   |
| The Top Shelf   | Drinks of different countries  | How juices, syrups and spirits are made | **Master:** A classic from its full recipe |

## Questions

Six for each NPC, 216 in all: easy in a path's first room, medium in its second, hard in its third.

- **Name That Dish** uses text clues.
- When a food has two common names, the answer gives both, such as "cilantro (coriander)".
- Recipes vary by cook and country. Ask only what defines a dish or a drink, and name the recipe
  standard where one exists.
- No brand or restaurant chain is needed to answer.
- The drinks path is about making and naming drinks. No question praises drinking or how much.
- Good places for a `sourceUrl`: established encyclopedias, national food agencies and, for cocktails, the International Bartenders
  Association's official list.
- Every question is checked as [Checking facts](challenge-worlds.md#checking-facts) says.
