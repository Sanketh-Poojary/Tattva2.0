# Tattva — Biodiversity, Microorganism & Bioinformatics Explorer

**Created by Sanketh Poojary** ([sanketh.tech](https://sanketh.tech))

Tattva is a multi-database, rank-free biodiversity and bioinformatics web application built with modular HTML, CSS, and JavaScript—ready to host directly on **GitHub Pages** with zero build steps or backend servers.

## Project File Structure

```text
tattva/
├── index.html        # Main semantic HTML layout & views (Discover, Photo ID, Daily News, Microbes, About)
├── css/
│   └── styles.css    # Midnight Emerald 3D theme, floating glass navbar, glowing search ring & equalizer bars
├── js/
│   ├── data.js       # Application state, 16-organism curated microbe atlas & biology trivia
│   ├── api.js        # Multi-database API connectors (GBIF, iNaturalist, NCBI, UniProt, Europe PMC, Wikipedia) & spell-check
│   └── app.js        # Spotlight renderer, Voice of the Organism player, Photo ID scanner, Field Notebook & Compare Matrix
└── README.md         # Deployment & architecture documentation
```

## Key Capabilities

* **Multi-Database Biological Search:** Queries **GBIF** (Animalia & Plantae), **iNaturalist**, **NCBI Entrez / Datasets v2**, **UniProt**, and **Wikipedia** in parallel with automatic typo recovery (e.g., `tigar` → *Panthera tigris*, `king kobra` → *Ophiophagus hannah*).
* **Voice of the Organism:** Streams live wild vocalizations from **iNaturalist Sounds** and **Wikimedia Commons Audio**.
* **Microorganism Database Hub:** Inspects bacteria, archaea, viruses, yeasts, and protists with live genome size (Mb), GC%, UniProt proteomes, and BacDive/LPSN links.
* **Photo Species ID:** Live camera capture and image upload using on-device **MobileNet Vision AI** (with optional **Gemini 3.8 Flash Vision** API key support).
* **Daily Biological Discoveries:** Live research paper feed from **Europe PMC** plus freshly photographed wildlife from **iNaturalist**.

## Hosting on GitHub Pages

1. Create a new public repository on GitHub and upload all files (`index.html`, `css/styles.css`, `js/data.js`, `js/api.js`, `js/app.js`, and `README.md`) keeping the `css/` and `js/` folders intact.
2. Open **Settings → Pages** in your repository.
3. Under **Build and deployment → Branch**, select **`main`** and **`/ (root)`**, then click **Save**.
4. Wait 1–2 minutes for GitHub Pages to publish your live site.
