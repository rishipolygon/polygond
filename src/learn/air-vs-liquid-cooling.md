---
title: Air vs liquid cooling
industry: ai
order: 11
track: core
summary: How data centers remove heat, why AI chips are pushing them from air to liquid, and what that changes inside the building.
resources: uptime, lbnl-data-centers, iea-energy-ai
---

Every unit of electricity a chip uses turns into heat, and that heat has to leave the building or the chips slow down and fail. Cooling choices decide how densely chips can be packed, how much extra power the site needs and how much water it uses.

## Air cooling

The traditional method blows cool air through the servers and carries the warm air away.

- **Hot and cold aisles:** racks face each other so cool air enters from one aisle and hot air exits into another, keeping the two from mixing.
- **Computer room air handlers** move the air and pass it over coils filled with chilled water or refrigerant.
- **Heat rejection** outside, using chillers, cooling towers or dry coolers, finally dumps the heat into the outdoor air.

Air is simple, well understood and easy to service. Its limit is physics: air holds little heat, so cooling a very dense rack takes huge volumes of fast-moving air, which wastes power and becomes impractical.

## Liquid cooling

Liquids carry far more heat than air for the same volume, so they can cool much denser racks.

- **Direct-to-chip:** coolant flows through metal "cold plates" mounted on the hottest chips. This is the leading approach for current AI servers. Fans often still cool the remaining parts.
- **Rear-door heat exchangers:** a liquid-cooled panel on the back of a rack catches hot exhaust air. Often a bridge for older buildings.
- **Immersion:** whole servers sit in a tank of non-conductive fluid. Very effective but requires different hardware and handling.

## What changes in the building

Moving to liquid cooling is not just a server change. It reshapes the facility:

- **Plumbing everywhere:** pipes, pumps and coolant distribution units (CDUs) that move fluid between the rack and the building's water loop.
- **Heavier floors:** dense, liquid-filled racks weigh more.
- **Warmer water:** chips can be cooled with water that is warm by human standards, which reduces the need for energy-hungry chillers and can lower the facility's overhead (see [How a data center uses power](/desk/how-a-data-center-uses-power)).
- **New risks:** leaks, coolant quality and new maintenance skills.

## The trade-offs

Liquid cooling allows denser racks and can be more efficient, but it costs more up front, adds complexity and ties the building more tightly to particular hardware designs. Older air-cooled buildings can struggle to host the latest AI racks without major retrofits.

## What to watch

- Whether new campuses are designed for liquid cooling from the start.
- Retrofits of existing air-cooled halls for AI tenants.
- Supply of cooling equipment such as CDUs and cold plates as demand grows.
