let currentMode = 'search'; // 'search' | 'ai'
// Tattva — UI Rendering, Voice Player, Photo ID Scanner, Microbe Hub & Interactive Tools
// =========================================================================
    // VIEW & MODE NAVIGATION
    // =========================================================================
    function switchView(view) {
      stopBioAudio();
      if (view !== 'photo') stopLiveCamera();
      currentView = view;
      ['discover', 'photo', 'news', 'microbes', 'about'].forEach(v => {
        document.getElementById(`view-${v}`).classList.toggle('hidden', v !== view);
      });
      updateNavHighlight();

      if (view === 'news' && !newsLoaded) {
        newsLoaded = true;
        loadScienceNews('all');
      }
      if (view === 'microbes') {
        renderMicrobeAtlas('all');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function updateNavHighlight() {
      const map = {
        discover: document.getElementById('nav-discover'),
        ai: document.getElementById('nav-ai'),
        photo: document.getElementById('nav-photo'),
        news: document.getElementById('nav-news'),
        microbes: document.getElementById('nav-microbes'),
        about: document.getElementById('nav-about')
      };
      Object.values(map).forEach(btn => {
        if (!btn) return;
        btn.className = 'px-3.5 py-1.5 rounded-full text-xs xl:text-sm font-semibold text-emerald-100/75 hover:text-white transition';
      });
      if (currentView === 'discover' && currentMode === 'ai' && map.ai) {
        map.ai.className = 'px-3.5 py-1.5 rounded-full text-xs xl:text-sm font-semibold bg-gradient-to-r from-blue-500/35 to-emerald-500/35 text-white border border-purple-400/35 transition';
      } else if (map[currentView]) {
        map[currentView].className = 'px-3.5 py-1.5 rounded-full text-xs xl:text-sm font-semibold bg-emerald-500/20 text-emerald-200 transition';
      }
    }

    function setMode(mode) {
      currentMode = mode;
      const aiPill = document.getElementById('ai-mode-pill');
      const aiSection = document.getElementById('ai-mode-section');
      const searchResults = document.getElementById('search-results-section');
      const input = document.getElementById('search-input');
      if (!aiSection || !searchResults || !input) return;

      if (mode === 'ai') {
        aiPill?.classList.add('active');
        aiSection.classList.remove('hidden');
        searchResults.classList.add('hidden');
        input.placeholder = 'Ask AI Mode anything + latest updates (e.g. "Latest on E. coli" or "Tiger vs Lion")...';
      } else {
        aiPill?.classList.remove('active');
        aiSection.classList.add('hidden');
        searchResults.classList.remove('hidden');
        input.placeholder = 'Search any species (e.g. Tiger, Nightingale, Ginkgo biloba, E. coli)...';
      }
      updateNavHighlight();
      updateAiModeBadge();
    }

    function toggleMode() {
      setMode(currentMode === 'search' ? 'ai' : 'search');
    }

    // =========================================================================
    // VOICE OF THE ORGANISM — BIOACOUSTICS PLAYER
    // =========================================================================
    function stopBioAudio() {
      if (activeBioAudio) {
        try { activeBioAudio.pause(); } catch {}
        activeBioAudio = null;
      }
    }

    async function mountVoicePlayer(containerId, taxonId, sciName, commonName) {
      const container = document.getElementById(containerId);
      if (!container) return;

      container.innerHTML = `
        <div class="p-4 rounded-2xl bg-[#071712] border border-emerald-400/20 flex items-center gap-3 text-xs text-emerald-200/75">
          <div class="w-4 h-4 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin shrink-0"></div>
          Searching live bioacoustic recordings for <em>${escHtml(sciName)}</em>...
        </div>`;

      const tracks = await fetchOrganismSounds(taxonId, sciName, commonName);
      if (!document.getElementById(containerId)) return;

      if (!tracks.length) {
        container.innerHTML = `
          <div class="p-4 rounded-2xl bg-[#071712] border border-emerald-500/15 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200/65">
            <span><strong>Voice of the Organism:</strong> No wild vocalization recordings available for this organism (likely silent or non-vocal).</span>
            <button onclick="speakText('${escJsAttr(commonName + '. ' + sciName)}')" class="px-3 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-semibold">Pronounce Name</button>
          </div>`;
        return;
      }

      const uid = 'bio_' + Math.random().toString(36).slice(2, 8);
      window[uid + '_tracks'] = tracks;
      window[uid + '_idx'] = 0;

      container.innerHTML = `
        <div id="${uid}_wrap" class="p-4 rounded-2xl bg-gradient-to-r from-[#071a14] via-[#09211b] to-[#081a21] border border-emerald-400/30">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2.5">
              <div id="${uid}_eq" class="flex items-end gap-1 h-5 px-1">
                <span class="eq-bar h-3"></span>
                <span class="eq-bar h-5"></span>
                <span class="eq-bar h-4"></span>
                <span class="eq-bar h-5"></span>
                <span class="eq-bar h-3"></span>
                <span class="eq-bar h-4"></span>
              </div>
              <span class="text-xs font-bold uppercase tracking-wider text-emerald-300">Voice of the Organism</span>
            </div>
            <div class="flex flex-wrap gap-1.5" id="${uid}_pills">
              ${tracks.map((_, i) => `
                <button onclick="selectBioTrack('${uid}', ${i})" class="bio-pill-${uid} px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${i === 0 ? 'bg-emerald-400 text-emerald-950' : 'bg-emerald-950 text-emerald-200 border border-emerald-500/25'}">Call ${i + 1}</button>
              `).join('')}
            </div>
          </div>

          <div class="flex items-center gap-3">
            <button id="${uid}_play" onclick="toggleBioPlay('${uid}')" class="w-10 h-10 rounded-full btn-3d flex items-center justify-center shrink-0" title="Play / Pause Organism Voice">
              <svg class="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </button>
            <div class="flex-1 min-w-0">
              <input id="${uid}_seek" type="range" min="0" max="100" value="0" class="bio-slider w-full" oninput="seekBioAudio('${uid}', this.value)" />
              <div class="flex items-center justify-between text-[11px] text-emerald-200/70 mt-1">
                <span id="${uid}_time">0:00 / 0:00</span>
                <span id="${uid}_meta" class="truncate ml-3">${escHtml(tracks[0].source)} · ${escHtml(tracks[0].recordist)}</span>
              </div>
            </div>
            <div class="hidden sm:flex items-center gap-1.5 w-24 shrink-0">
              <svg class="w-3.5 h-3.5 text-emerald-300" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5 6 9H2v6h4l5 4V5Z"/></svg>
              <input type="range" min="0" max="1" step="0.05" value="0.9" class="bio-slider w-full" oninput="if(activeBioAudio) activeBioAudio.volume=this.value" />
            </div>
          </div>
          <audio id="${uid}_audio" preload="none" src="${escHtml(tracks[0].url)}"></audio>
        </div>
      `;

      wireBioAudioEvents(uid);
    }

    function wireBioAudioEvents(uid) {
      const audio = document.getElementById(uid + '_audio');
      const eq = document.getElementById(uid + '_eq');
      const playBtn = document.getElementById(uid + '_play');
      const seek = document.getElementById(uid + '_seek');
      const timeEl = document.getElementById(uid + '_time');
      if (!audio) return;

      audio.addEventListener('play', () => {
        if (activeBioAudio && activeBioAudio !== audio) activeBioAudio.pause();
        activeBioAudio = audio;
        eq?.classList.add('eq-playing');
        if (playBtn) playBtn.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
      });

      const onStop = () => {
        eq?.classList.remove('eq-playing');
        if (playBtn) playBtn.innerHTML = '<svg class="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
      };
      audio.addEventListener('pause', onStop);
      audio.addEventListener('ended', onStop);

      audio.addEventListener('timeupdate', () => {
        if (!audio.duration) return;
        seek.value = (audio.currentTime / audio.duration) * 100;
        timeEl.textContent = `${formatTimeSec(audio.currentTime)} / ${formatTimeSec(audio.duration)}`;
      });

      audio.addEventListener('loadedmetadata', () => {
        timeEl.textContent = `0:00 / ${formatTimeSec(audio.duration)}`;
      });
    }

    function toggleBioPlay(uid) {
      const audio = document.getElementById(uid + '_audio');
      if (!audio) return;
      if (audio.paused) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    }

    function seekBioAudio(uid, pct) {
      const audio = document.getElementById(uid + '_audio');
      if (audio && audio.duration) {
        audio.currentTime = (pct / 100) * audio.duration;
      }
    }

    function selectBioTrack(uid, idx) {
      const tracks = window[uid + '_tracks'] || [];
      const t = tracks[idx];
      const audio = document.getElementById(uid + '_audio');
      const meta = document.getElementById(uid + '_meta');
      if (!t || !audio) return;

      audio.pause();
      audio.src = t.url;
      audio.load();
      audio.play().catch(() => {});
      if (meta) meta.textContent = `${t.source} · ${t.recordist}`;

      document.querySelectorAll(`.bio-pill-${uid}`).forEach((b, i) => {
        b.className = `bio-pill-${uid} px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${i === idx ? 'bg-emerald-400 text-emerald-950' : 'bg-emerald-950 text-emerald-200 border border-emerald-500/25'}`;
      });
    }

    // =========================================================================
    // DIRECT RANK-FREE SINGLE ANSWER SEARCH
    // =========================================================================
    function openSearchSidebarCamera() {
      switchView('photo');
      setTimeout(() => {
        if (typeof startLiveCamera === 'function') startLiveCamera();
      }, 150);
    }

    function openSearchSidebarUpload() {
      switchView('photo');
      setTimeout(() => {
        const fileInp = document.getElementById('photo-file-input');
        if (fileInp) fileInp.click();
      }, 150);
    }

    async function runQuery(q) {
      const query = (q || '').trim();
      if (!query) return;
      if (currentView !== 'discover') switchView('discover');
      document.getElementById('search-input').value = query;
      document.getElementById('clear-btn').classList.remove('hidden');
      document.getElementById('autocomplete-box').classList.add('hidden');

      if (currentMode === 'ai') {
        await askAi(query);
        return;
      }

      stopBioAudio();
      document.getElementById('initial-showcase').classList.add('hidden');
      document.getElementById('spotlight-container').innerHTML = '';
      document.getElementById('alternatives-container').innerHTML = '';
      document.getElementById('loader').classList.remove('hidden');

      const result = await resolveSingleOrganism(query);
      document.getElementById('loader').classList.add('hidden');

      if (!result.found) {
        document.getElementById('spotlight-container').innerHTML = `
          <div class="card-3d rounded-3xl p-8 text-center">
            <h3 class="font-display text-2xl font-bold text-white mb-2">Organism Not Located</h3>
            <p class="text-sm text-emerald-200/75 mb-5">No direct match found for "<strong>${escHtml(query)}</strong>" in iNaturalist or NCBI.</p>
            <div class="flex flex-wrap justify-center gap-3">
              <button onclick="switchView('photo')" class="px-4 py-2 rounded-full text-xs font-bold bg-emerald-950 hover:bg-emerald-900 border border-emerald-400/30 text-emerald-200">Identify via Photo ID</button>
              <button onclick="surpriseMe()" class="btn-3d px-4 py-2 rounded-full text-xs">Surprise Organism</button>
            </div>
          </div>`;
        return;
      }

      currentSpotlightData = result;
      renderSpotlight(result);
      renderAlternatives(result.alternatives);
    }

    function renderSpotlight(d) {
      const isSaved = notebook.some(item => item.scientificName === d.scientificName);
      const mainImg = d.photos[0] || '';
      const thumbsHtml = d.photos.length > 1 ? `
        <div class="flex gap-2 mt-3 overflow-x-auto pb-1">
          ${d.photos.map((p, idx) => `
            <img src="${escHtml(p)}" onclick="document.getElementById('spot-hero-img').src='${escHtml(p)}'" alt="Thumbnail ${idx + 1}" class="w-16 h-12 object-cover rounded-xl cursor-pointer border border-emerald-400/25 hover:border-emerald-300 transition shrink-0" />
          `).join('')}
        </div>` : '';

      const statusBadge = d.status
        ? `<span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30 capitalize">${escHtml(d.status)}</span>`
        : '';

      const taxIdPill = d.ncbi?.taxId
        ? `<span class="px-3 py-1 rounded-full text-xs font-mono font-bold bg-sky-500/15 text-sky-300 border border-sky-400/30">NCBI TaxID: ${escHtml(d.ncbi.taxId)}</span>`
        : `<span class="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-400/30">NCBI Direct Link</span>`;

      const correctionBanner = d.correctedFrom
        ? `<div class="mb-4 px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200 flex items-center gap-2">
             <span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span>
             <span>Auto-corrected spelling from <strong>"${escHtml(d.correctedFrom)}"</strong> to verified organism <strong>"${escHtml(d.commonName)}"</strong> (<em>${escHtml(d.scientificName)}</em>).</span>
           </div>`
        : '';

      document.getElementById('spotlight-container').innerHTML = `
        ${correctionBanner}
        <article class="card-3d rounded-3xl p-5 sm:p-8">
          <div class="grid lg:grid-cols-12 gap-6 items-start">
            <!-- Left Visuals -->
            <div class="lg:col-span-5">
              ${mainImg
                ? `<div class="rounded-2xl overflow-hidden border border-emerald-400/20 bg-emerald-950/60 aspect-[4/3]">
                     <img id="spot-hero-img" src="${escHtml(mainImg)}" alt="${escHtml(d.commonName)}" class="w-full h-full object-cover" />
                   </div>`
                : `<div class="rounded-2xl border border-sky-400/25 bg-gradient-to-br from-emerald-950 via-teal-950 to-sky-950 aspect-[4/3] flex flex-col items-center justify-center p-6 text-center">
                     <svg class="w-14 h-14 text-sky-400/70 mb-2" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24">
                       <circle cx="12" cy="12" r="7"/><path stroke-linecap="round" d="M12 2v3m0 14v3M2 12h3m14 0h3M6.3 6.3l2.1 2.1m7.2 7.2 2.1 2.1m0-11.4-2.1 2.1m-7.2 7.2-2.1 2.1"/>
                     </svg>
                     <span class="text-xs font-semibold text-sky-200/80">Microbial / Genomics Specimen</span>
                   </div>`
              }
              ${thumbsHtml}
            </div>

            <!-- Right Knowledge Panel (Strictly Zero Rank Badges) -->
            <div class="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div class="flex flex-wrap items-center gap-2 mb-2.5">
                  ${d.logicalKingdom ? `<span class="px-3 py-1 rounded-full text-xs font-extrabold border ${d.logicalKingdom.badgeClass}">${escHtml(d.logicalKingdom.badgeLabel)}</span>` : ''}
                  ${taxIdPill}
                  ${statusBadge}
                  ${d.observations ? `<span class="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">${d.observations.toLocaleString()} Global Sightings</span>` : ''}
                </div>

                <h2 class="font-display text-3xl sm:text-4xl font-black text-white leading-tight">${escHtml(d.commonName)}</h2>
                <p class="text-base italic text-emerald-300/85 mb-3">${escHtml(d.scientificName)}</p>

                ${d.logicalKingdom ? `
                  <div class="logic-verdict-box rounded-2xl px-4 py-2.5 mb-4 text-xs sm:text-sm text-emerald-50">
                    <strong>Answer:</strong> ${escHtml(d.logicalKingdom.reason)}
                  </div>
                ` : ''}

                <p class="text-sm sm:text-base text-emerald-100/85 leading-relaxed mb-5">${escHtml(d.description)}</p>

                <!-- Action Buttons -->
                <div class="flex flex-wrap gap-2 mb-5">
                  <button onclick="speakText('${escJsAttr(d.commonName + '. ' + d.scientificName + '. ' + d.description)}')" class="px-4 py-2 rounded-full text-xs font-bold bg-emerald-950 hover:bg-emerald-900 border border-emerald-400/25 text-emerald-200 transition">Listen Aloud</button>
                  <button onclick="saveCurrentToNotebook()" class="px-4 py-2 rounded-full text-xs font-bold ${isSaved ? 'bg-amber-400/20 text-amber-200 border-amber-400/40' : 'bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border-emerald-400/25'} border transition">
                    ${isSaved ? 'Saved in Notebook' : 'Save to Notebook'}
                  </button>
                  ${d.gbif ? `<a href="${escHtml(d.gbif.url)}" target="_blank" rel="noopener" class="px-4 py-2 rounded-full text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 transition">GBIF Species &nearr;</a>` : ''}
                </div>
              </div>

              <!-- Voice of the Organism Live Bioacoustics Mount -->
              <div id="spotlight-voice-box" class="mb-5"></div>

              <!-- NCBI Genomics & Bioinformatics Hub -->
              <div class="p-4 rounded-2xl bg-[#071611] border border-sky-400/25">
                <div class="flex items-center justify-between gap-2 mb-3">
                  <span class="text-xs font-bold uppercase tracking-wider text-sky-300">NCBI Database &amp; Molecular Hub</span>
                  ${d.ncbi?.division ? `<span class="text-[11px] text-emerald-200/60">${escHtml(d.ncbi.division)}</span>` : ''}
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <a href="${d.ncbiUrls.taxonomy}" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-center text-xs font-bold text-sky-200 transition">NCBI Taxonomy &nearr;</a>
                  <a href="${d.ncbiUrls.genome}" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-center text-xs font-bold text-emerald-200 transition">NCBI Genome &nearr;</a>
                  <a href="${d.ncbiUrls.genbank}" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/30 text-center text-xs font-bold text-purple-200 transition">GenBank DNA &nearr;</a>
                  <a href="${d.ncbiUrls.pubmed}" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-center text-xs font-bold text-amber-200 transition">PubMed Papers &nearr;</a>
                </div>
              </div>
            </div>
          </div>

          <!-- Auto Microorganism Genomics Enrichment (if microbial) -->
          <div id="spotlight-microbe-enrichment" class="mt-5"></div>

          <!-- Embedded Live Occurrence Map -->
          ${d.id ? `
            <div class="mt-6 pt-6 border-t border-emerald-500/15">
              <div class="flex items-center justify-between mb-3">
                <h3 class="font-display text-lg font-bold text-emerald-100">Live Global Occurrence Map</h3>
                <span class="text-xs text-emerald-300/70">Real-time iNaturalist GPS sightings</span>
              </div>
              <div id="spotlight-map" class="w-full h-64 sm:h-72 rounded-2xl overflow-hidden border border-emerald-400/20"></div>
            </div>
          ` : ''}
        </article>
      `;

      // Mount async bioacoustics player
      if (!d.isMicrobe) {
        mountVoicePlayer('spotlight-voice-box', d.id, d.scientificName, d.commonName);
      } else {
        document.getElementById('spotlight-voice-box').innerHTML = '';
        mountInlineMicrobeMetrics('spotlight-microbe-enrichment', d.scientificName, d.ncbi?.taxId, d.ncbiUrls);
      }

      if (d.id) {
        setTimeout(() => initLeafletMap('spotlight-map', d.id, 'main'), 120);
      }
    }

    async function mountInlineMicrobeMetrics(containerId, sciName, taxId, urls) {
      const box = document.getElementById(containerId);
      if (!box) return;
      box.innerHTML = `<div class="p-4 rounded-2xl bg-sky-950/35 border border-sky-400/25 text-xs text-sky-200/80">Loading live NCBI Datasets v2 genome &amp; UniProt proteome metrics for <em>${escHtml(sciName)}</em>...</div>`;

      const [genome, proteome] = await Promise.all([
        fetchNcbiGenomeMetrics(taxId),
        fetchUniProtProteome(taxId)
      ]);
      if (!document.getElementById(containerId)) return;

      box.innerHTML = `
        <div class="p-5 rounded-2xl bg-gradient-to-r from-[#071a1f] to-[#081f1b] border border-sky-400/30">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-sky-300">Microorganism Genome &amp; Proteome Snapshot</span>
            <button onclick="switchView('microbes'); inspectMicrobe('${escJsAttr(sciName)}')" class="text-xs font-bold text-emerald-300 hover:underline">Open Full Microbe Hub &rarr;</button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div class="p-3 rounded-xl bg-emerald-950/70 border border-sky-400/20">
              <div class="text-[10px] uppercase text-sky-300/75 font-bold">Genome Size</div>
              <div class="text-sm font-mono font-bold text-white mt-0.5">${escHtml(genome?.sizeMb || 'See NCBI')}</div>
            </div>
            <div class="p-3 rounded-xl bg-emerald-950/70 border border-sky-400/20">
              <div class="text-[10px] uppercase text-sky-300/75 font-bold">GC Content</div>
              <div class="text-sm font-mono font-bold text-white mt-0.5">${escHtml(genome?.gcPercent || 'See NCBI')}</div>
            </div>
            <div class="p-3 rounded-xl bg-emerald-950/70 border border-sky-400/20">
              <div class="text-[10px] uppercase text-sky-300/75 font-bold">Assembly Level</div>
              <div class="text-sm font-bold text-emerald-200 mt-0.5">${escHtml(genome?.level || 'Reference')}</div>
            </div>
            <div class="p-3 rounded-xl bg-emerald-950/70 border border-sky-400/20">
              <div class="text-[10px] uppercase text-sky-300/75 font-bold">UniProt Proteins</div>
              <div class="text-sm font-mono font-bold text-amber-200 mt-0.5">${proteome?.proteinCount ? proteome.proteinCount.toLocaleString() : 'Indexed'}</div>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <a href="${urls.uniprot}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-indigo-200">UniProt Proteome &nearr;</a>
            <a href="${urls.bacdive}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-full text-xs font-bold bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/30 text-teal-200">BacDive (DSMZ) &nearr;</a>
            <a href="${urls.lpsn}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200">LPSN Nomenclature &nearr;</a>
          </div>
        </div>`;
    }

    function initLeafletMap(elementId, taxonId, slot) {
      const el = document.getElementById(elementId);
      if (!el || typeof L === 'undefined') return;
      if (slot === 'main' && activeMap) { activeMap.remove(); activeMap = null; }
      if (slot === 'photo' && photoMap) { photoMap.remove(); photoMap = null; }

      const map = L.map(el, { scrollWheelZoom: false }).setView([20, 10], 2);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO', maxZoom: 18
      }).addTo(map);
      L.tileLayer(`https://api.inaturalist.org/v1/points/{z}/{x}/{y}.png?taxon_id=${taxonId}`, {
        attribution: 'Sightings &copy; iNaturalist', maxZoom: 18
      }).addTo(map);

      if (slot === 'main') activeMap = map;
      if (slot === 'photo') photoMap = map;
      setTimeout(() => map.invalidateSize(), 200);
    }

    function renderAlternatives(alts) {
      const box = document.getElementById('alternatives-container');
      if (!alts || !alts.length) { box.innerHTML = ''; return; }
      box.innerHTML = `
        <div class="text-center">
          <button onclick="document.getElementById('alts-grid').classList.toggle('hidden')" class="px-4 py-2 rounded-full text-xs font-semibold bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/20 text-emerald-200/80 transition">
            Not what you meant? Show other close name matches (${alts.length})
          </button>
        </div>
        <div id="alts-grid" class="hidden grid sm:grid-cols-2 gap-4 mt-4">
          ${alts.map(t => {
            const img = t.default_photo?.square_url || '';
            const cname = t.preferred_common_name || t.name;
            const ncbiLink = `https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?name=${encodeURIComponent(t.name)}`;
            return `
              <div class="card-3d rounded-2xl p-3.5 flex items-center gap-3.5">
                <div onclick="runQuery('${escJsAttr(t.name)}')" class="w-14 h-14 rounded-xl overflow-hidden bg-emerald-950 shrink-0 cursor-pointer border border-emerald-500/20">
                  ${img ? `<img src="${escHtml(img)}" alt="${escHtml(cname)}" class="w-full h-full object-cover" />` : ''}
                </div>
                <div onclick="runQuery('${escJsAttr(t.name)}')" class="flex-1 min-w-0 cursor-pointer">
                  <h4 class="font-display font-bold text-white truncate">${escHtml(cname)}</h4>
                  <p class="text-xs italic text-emerald-300/75 truncate">${escHtml(t.name)}</p>
                </div>
                <a href="${ncbiLink}" target="_blank" rel="noopener" class="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-[11px] font-bold text-sky-200 shrink-0">NCBI &nearr;</a>
              </div>`;
          }).join('')}
        </div>`;
    }

    // =========================================================================
    // AI MODE ENGINE (Built-in Bio-Synthesis + Gemini 3.8 Flash)
    // =========================================================================
    async function callGeminiApi(userPrompt, liveContext, inlineImageBase64 = null) {
      if (!geminiApiKey) return { text: '', error: '' };
      try {
        const parts = [{
          text: `You are Tattva AI, an accurate biodiversity, microbiology, and bioinformatics assistant. Never output numbered rank lists. Ground answers in the live context when provided:\n\n${liveContext}\n\nUser request: ${userPrompt}`
        }];
        if (inlineImageBase64) {
          parts.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: inlineImageBase64.replace(/^data:image\/\w+;base64,/, '')
            }
          });
        }
        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiApiKey
          },
          body: JSON.stringify({ contents: [{ parts }] })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          return { text: '', error: errData?.error?.message || `API HTTP ${res.status}` };
        }
        const data = await res.json();
        return { text: data?.candidates?.[0]?.content?.parts?.[0]?.text || '', error: '' };
      } catch (e) {
        return { text: '', error: e.message || 'Network error' };
      }
    }



    function extractAiSubject(prompt) {
      const cleaned = (prompt || '').trim();
      const vsMatch = cleaned.match(/(?:compare\s+)?(.+?)\s+(?:vs\.?|versus|and|with)\s+(.+)/i);
      if (vsMatch && /compare|vs\.?|versus|difference/i.test(cleaned)) {
        const cleanPart = s => s.replace(/^(what is the difference between|compare|tell me about|latest on)\s+/i, '').replace(/[?.!]+$/, '').trim();
        return { type: 'compare', a: cleanPart(vsMatch[1]), b: cleanPart(vsMatch[2]) };
      }
      const stripped = cleaned
        .replace(/^(latest discoveries and genome facts about|recent research updates on|is|tell me about|explain|what is|what are|latest on|latest news on|updates on)\s+/i, '')
        .replace(/\b(an animal or plant and what is its latest conservation status\??|latest discoveries|genome facts|research updates|latest|news|updates|biology|genomics)\b/gi, '')
        .replace(/[?.!]+$/, '')
        .trim();
      return { type: 'single', subject: stripped || cleaned };
    }

    async function askAi(promptText) {
      const prompt = (promptText || '').trim();
      if (!prompt) return;
      if (currentView !== 'discover') switchView('discover');
      if (currentMode !== 'ai') setMode('ai');

      document.getElementById('search-input').value = '';
      document.getElementById('clear-btn')?.classList.add('hidden');
      document.getElementById('ai-starter-prompts')?.classList.add('hidden');

      const feed = document.getElementById('ai-feed');
      const turnId = 'ai-turn-' + Date.now();
      feed.insertAdjacentHTML('beforeend', `
        <div class="flex justify-end">
          <div class="ai-bubble-user max-w-xl px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm text-emerald-50 font-medium">${escHtml(prompt)}</div>
        </div>
        <div id="${turnId}" class="card-3d rounded-3xl p-5 sm:p-6">
          <div class="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            Synthesizing live organism data &amp; latest findings...
          </div>
        </div>`);

      const turnEl = document.getElementById(turnId);
      turnEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      const intent = extractAiSubject(prompt);
      const useSearch = Boolean(document.getElementById('ai-search-grounding-toggle')?.checked);
      const modelName = localStorage.getItem('tattva_gemini_model') || 'gemini-3.8-flash';

      let bodyHtml = '';
      let sourcesChips = [];
      let apiNotice = '';
      let speakSummary = '';

      if (intent.type === 'compare') {
        const [orgA, orgB, papersA] = await Promise.all([
          resolveSingleOrganism(intent.a),
          resolveSingleOrganism(intent.b),
          fetchLatestPapersForTopic(intent.a, 2)
        ]);
        const ctx = `A: ${orgA.commonName} (${orgA.scientificName}) [${orgA.logicalKingdom?.category || 'Organism'}] - ${orgA.description}\nB: ${orgB.commonName} (${orgB.scientificName}) [${orgB.logicalKingdom?.category || 'Organism'}] - ${orgB.description}`;
        const gem = geminiApiKey ? await callGeminiWithLatestSearch(prompt, ctx, useSearch, modelName) : { text: '', sources: [], error: '' };
        if (gem.error) apiNotice = `<p class="text-[11px] text-amber-300/85 mb-2">Gemini API note (${escHtml(gem.error)}) — showing live database synthesis.</p>`;

        if (gem.text) {
          bodyHtml = formatSimpleMarkdown(gem.text);
          speakSummary = gem.text;
        } else {
          bodyHtml = `
            <div class="grid sm:grid-cols-2 gap-3 mb-3">
              <div class="well-3d rounded-2xl p-4">
                <span class="text-[11px] font-bold text-emerald-300">${escHtml(orgA.logicalKingdom?.badgeLabel || 'Organism')}</span>
                <h3 class="font-display text-lg font-bold text-white mt-0.5">${escHtml(orgA.commonName)} <span class="italic text-xs font-normal text-emerald-300">(${escHtml(orgA.scientificName)})</span></h3>
                <p class="text-xs text-emerald-100/80 mt-1.5 leading-relaxed">${escHtml(orgA.description.slice(0, 240))}${orgA.description.length > 240 ? '...' : ''}</p>
              </div>
              <div class="well-3d rounded-2xl p-4">
                <span class="text-[11px] font-bold text-amber-300">${escHtml(orgB.logicalKingdom?.badgeLabel || 'Organism')}</span>
                <h3 class="font-display text-lg font-bold text-white mt-0.5">${escHtml(orgB.commonName)} <span class="italic text-xs font-normal text-emerald-300">(${escHtml(orgB.scientificName)})</span></h3>
                <p class="text-xs text-emerald-100/80 mt-1.5 leading-relaxed">${escHtml(orgB.description.slice(0, 240))}${orgB.description.length > 240 ? '...' : ''}</p>
              </div>
            </div>`;
          speakSummary = `${orgA.commonName} versus ${orgB.commonName}. ${orgA.description}`;
        }

        if (orgA.gbif?.url) sourcesChips.push({ title: `GBIF: ${orgA.scientificName}`, url: orgA.gbif.url });
        if (orgB.gbif?.url) sourcesChips.push({ title: `GBIF: ${orgB.scientificName}`, url: orgB.gbif.url });
        sourcesChips.push({ title: `NCBI: ${orgA.scientificName}`, url: orgA.ncbiUrls.taxonomy });
        papersA.forEach(p => sourcesChips.push({ title: `${p.date} · ${p.title.slice(0, 42)}`, url: p.url }));
        gem.sources.forEach(s => sourcesChips.push(s));
      } else {
        const [org, papers] = await Promise.all([
          resolveSingleOrganism(intent.subject),
          fetchLatestPapersForTopic(intent.subject, 3)
        ]);
        const paperSummary = papers.map(p => `- (${p.date}) ${p.title} [${p.journal}]`).join('\n');
        const ctx = `Organism: ${org.commonName} (${org.scientificName}). Classification: ${org.logicalKingdom?.reason || 'Verified organism'}. NCBI TaxID: ${org.ncbi?.taxId || 'N/A'}. Sightings: ${org.observations}. Summary: ${org.description}\nLatest Europe PMC Papers:\n${paperSummary || 'None'}`;
        const gem = geminiApiKey ? await callGeminiWithLatestSearch(prompt, ctx, useSearch, modelName) : { text: '', sources: [], error: '' };
        if (gem.error) apiNotice = `<p class="text-[11px] text-amber-300/85 mb-2">Gemini API note (${escHtml(gem.error)}) — showing live database + latest papers synthesis.</p>`;

        if (gem.text) {
          bodyHtml = formatSimpleMarkdown(gem.text);
          speakSummary = gem.text;
        } else if (org.found) {
          const thumb = org.photos[0] ? `<img src="${escHtml(org.photos[0])}" alt="${escHtml(org.commonName)}" class="w-24 h-24 rounded-2xl object-cover border border-emerald-400/25 shrink-0" />` : '';
          const papersListHtml = papers.length
            ? `<div class="mt-4 pt-3 border-t border-emerald-500/15">
                 <div class="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">Latest Published Research (Europe PMC)</div>
                 <ul class="space-y-1.5 text-xs">
                   ${papers.map(p => `<li><a href="${escHtml(p.url)}" target="_blank" rel="noopener" class="text-emerald-200 hover:text-emerald-300 underline">${escHtml(p.title)}</a> <span class="text-emerald-200/55">(${escHtml(p.date)} · ${escHtml(p.journal)})</span></li>`).join('')}
                 </ul>
               </div>`
            : '';

          bodyHtml = `
            <div class="flex flex-col sm:flex-row gap-4 items-start">
              ${thumb}
              <div class="flex-1">
                <div class="flex flex-wrap items-center gap-2 mb-1.5">
                  ${org.logicalKingdom ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${org.logicalKingdom.badgeClass}">${escHtml(org.logicalKingdom.badgeLabel)}</span>` : ''}
                  ${org.ncbi?.taxId ? `<span class="text-[11px] font-mono text-sky-300">TaxID: ${escHtml(org.ncbi.taxId)}</span>` : ''}
                </div>
                <h3 class="font-display text-xl font-bold text-white">${escHtml(org.commonName)} <span class="text-sm font-normal italic text-emerald-300">(${escHtml(org.scientificName)})</span></h3>
                ${org.logicalKingdom ? `<p class="text-xs text-emerald-200/90 mt-1.5"><strong>Answer:</strong> ${escHtml(org.logicalKingdom.reason)}</p>` : ''}
                <p class="mt-2 text-sm text-emerald-100/85 leading-relaxed">${escHtml(org.description)}</p>
                ${papersListHtml}
              </div>
            </div>`;
          speakSummary = `${org.commonName}. ${org.logicalKingdom?.reason || ''} ${org.description}`;
        } else {
          bodyHtml = `<p class="text-sm text-emerald-100/80">No direct organism match found for "<strong>${escHtml(prompt)}</strong>". Try a species name or save a Gemini API key under <strong>API Key</strong> for open-ended questions.</p>`;
        }

        if (org.found) {
          if (org.gbif?.url) sourcesChips.push({ title: `GBIF ${org.gbif.kingdom}`, url: org.gbif.url });
          sourcesChips.push({ title: 'NCBI Taxonomy', url: org.ncbiUrls.taxonomy });
          sourcesChips.push({ title: 'PubMed', url: org.ncbiUrls.pubmed });
          papers.forEach(p => sourcesChips.push({ title: `${p.date} · Paper`, url: p.url }));
          gem.sources.forEach(s => sourcesChips.push(s));
        }
      }

      const uniqueSources = [];
      const seenSrc = new Set();
      for (const s of sourcesChips) {
        if (s?.url && !seenSrc.has(s.url)) {
          seenSrc.add(s.url);
          uniqueSources.push(s);
        }
      }

      turnEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            Tattva AI Mode · ${geminiApiKey && !apiNotice ? escHtml(modelName) + (useSearch ? ' + Search' : '') : 'Live Databases + Europe PMC'}
          </div>
          <div class="flex items-center gap-3">
            ${speakSummary ? `<button type="button" onclick="speakText('${escJsAttr(speakSummary.slice(0, 600))}')" class="text-xs text-emerald-300/85 hover:text-emerald-200 font-semibold">Listen</button>` : ''}
            ${intent.type === 'single' ? `<button type="button" onclick="setMode('search'); runQuery('${escJsAttr(intent.subject)}')" class="text-xs text-sky-300 hover:underline font-semibold">Direct Spotlight &rarr;</button>` : ''}
          </div>
        </div>
        ${apiNotice}
        <div class="text-sm text-emerald-100/90 leading-relaxed space-y-2">${bodyHtml}</div>
        ${uniqueSources.length ? `
          <div class="flex flex-wrap gap-2 mt-4 pt-3 border-t border-emerald-500/15">
            ${uniqueSources.slice(0, 5).map(s => `<a href="${escHtml(s.url)}" target="_blank" rel="noopener" class="px-3 py-1 rounded-full text-[11px] font-bold well-3d text-sky-200 hover:border-sky-400/40 transition">${escHtml(s.title)} &nearr;</a>`).join('')}
          </div>` : ''}
      `;
    }

    function clearAiThread() {
      const feed = document.getElementById('ai-feed');
      if (feed) feed.innerHTML = '';
      document.getElementById('ai-starter-prompts')?.classList.remove('hidden');
    }

    function openAiSettings() {
      const keyInp = document.getElementById('ai-modal-key-input');
      const modInp = document.getElementById('ai-model-input');
      if (keyInp) keyInp.value = geminiApiKey;
      if (modInp) modInp.value = localStorage.getItem('tattva_gemini_model') || 'gemini-3.8-flash';
      document.getElementById('ai-settings-modal')?.classList.remove('hidden');
    }

    function closeAiSettings() {
      document.getElementById('ai-settings-modal')?.classList.add('hidden');
    }

    function saveAiModalKey() {
      const keyInp = document.getElementById('ai-modal-key-input');
      const modInp = document.getElementById('ai-model-input');
      if (keyInp) {
        geminiApiKey = keyInp.value.trim();
        localStorage.setItem('tattva_gemini_key', geminiApiKey);
      }
      if (modInp && modInp.value.trim()) {
        localStorage.setItem('tattva_gemini_model', modInp.value.trim());
      }
      updateAiModeBadge();
      updateAiBadges();
      closeAiSettings();
    }

    function updateAiModeBadge() {
      const badge = document.getElementById('ai-engine-badge');
      if (!badge) return;
      const model = localStorage.getItem('tattva_gemini_model') || 'gemini-3.8-flash';
      badge.textContent = geminiApiKey ? `${model} + Live Data` : 'Live Bio + Latest Feed';
    }

    // =========================================================================
    // PHOTO ID (LIVE CAMERA + UPLOAD + GEMINI VISION / MOBILENET FALLBACK)
    // =========================================================================
    function compressImageFile(fileOrCanvas) {
      return new Promise((resolve) => {
        const finalize = (imgEl) => {
          const maxDim = 1024;
          let w = imgEl.naturalWidth || imgEl.videoWidth || imgEl.width;
          let h = imgEl.naturalHeight || imgEl.videoHeight || imgEl.height;
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(imgEl, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };

        if (fileOrCanvas instanceof HTMLVideoElement) {
          finalize(fileOrCanvas);
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => finalize(img);
          img.src = ev.target.result;
        };
        reader.readAsDataURL(fileOrCanvas);
      });
    }

    async function handlePhotoUpload(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      stopLiveCamera();
      currentPhotoBase64 = await compressImageFile(file);
      showPhotoPreview(currentPhotoBase64);
    }

    function showPhotoPreview(dataUrl) {
      const img = document.getElementById('photo-preview-img');
      img.src = dataUrl;
      img.classList.remove('hidden');
      document.getElementById('photo-placeholder').classList.add('hidden');
      document.getElementById('camera-video').classList.add('hidden');
    }

    async function startLiveCamera() {
      stopLiveCamera();
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cameraFacing } });
        const video = document.getElementById('camera-video');
        video.srcObject = cameraStream;
        video.classList.remove('hidden');
        document.getElementById('photo-preview-img').classList.add('hidden');
        document.getElementById('photo-placeholder').classList.add('hidden');
        document.getElementById('snap-cam-btn').classList.remove('hidden');
        document.getElementById('flip-cam-btn').classList.remove('hidden');
        document.getElementById('stop-cam-btn').classList.remove('hidden');
      } catch {
        alert('Camera permission unavailable in this browser context. Please use Upload or Mobile Camera instead.');
      }
    }

    function flipCamera() {
      cameraFacing = cameraFacing === 'environment' ? 'user' : 'environment';
      startLiveCamera();
    }

    async function captureCameraFrame() {
      const video = document.getElementById('camera-video');
      if (!video || !cameraStream) return;
      currentPhotoBase64 = await compressImageFile(video);
      stopLiveCamera();
      showPhotoPreview(currentPhotoBase64);
    }

    function stopLiveCamera() {
      if (cameraStream) {
        cameraStream.getTracks().forEach(t => t.stop());
        cameraStream = null;
      }
      document.getElementById('camera-video')?.classList.add('hidden');
      document.getElementById('snap-cam-btn')?.classList.add('hidden');
      document.getElementById('flip-cam-btn')?.classList.add('hidden');
      document.getElementById('stop-cam-btn')?.classList.add('hidden');
    }

    function loadScriptOnce(src) {
      return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    }

    async function classifyWithMobileNet(imgEl) {
      if (!mobilenetModelPromise) {
        mobilenetModelPromise = (async () => {
          await loadScriptOnce('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js');
          await loadScriptOnce('https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js');
          return window.mobilenet.load();
        })();
      }
      const model = await mobilenetModelPromise;
      const preds = await model.classify(imgEl);
      if (!preds?.length) return null;
      const top = preds[0];
      const cleanName = top.className.split(',')[0].trim();
      return {
        commonName: cleanName,
        scientificName: cleanName,
        confidence: Math.round(top.probability * 100) + '%',
        visualClues: 'Classified locally in your browser using TensorFlow.js MobileNet.',
        safetyNote: 'Always verify wild plants, fungi, or venomous animals with local experts before touching.',
        lookAlikes: preds.slice(1, 3).map(p => p.className.split(',')[0].trim()),
        engine: 'MobileNet On-Device Vision'
      };
    }

    async function identifyCurrentPhoto() {
      if (!currentPhotoBase64) {
        alert('Please capture or upload a photo first.');
        return;
      }
      const hint = document.getElementById('photo-hint-input').value.trim();
      const loader = document.getElementById('photo-loader');
      const loaderMsg = document.getElementById('photo-loader-msg');
      const out = document.getElementById('photo-result-container');
      out.innerHTML = '';
      loader.classList.remove('hidden');

      let vision = null;

      // Engine 1: Gemini 3.8 Flash Vision (if key saved)
      if (geminiApiKey) {
        loaderMsg.textContent = 'Analyzing specimen with Gemini 3.8 Flash Vision...';
        const prompt = `Identify the living organism in this image. Return ONLY valid JSON with keys: "commonName", "scientificName", "confidence" (e.g. "High (92%)"), "visualClues" (1-2 sentences), "safetyNote" (toxicity/venom note or "Harmless / standard caution"), "lookAlikes" (array of up to 2 similar species names). ${hint ? 'User habitat hint: ' + hint : ''}`;
        const gem = await callGeminiApi(prompt, 'Strict JSON biological photo identification.', currentPhotoBase64);
        if (gem.text) {
          try {
            const jsonStr = gem.text.replace(/```json|```/gi, '').trim();
            const parsed = JSON.parse(jsonStr);
            if (parsed?.scientificName || parsed?.commonName) {
              vision = { ...parsed, engine: 'Gemini 3.8 Flash Vision' };
            }
          } catch {}
        }
      }

      // Engine 2: Zero-key TensorFlow.js MobileNet fallback
      if (!vision) {
        loaderMsg.textContent = 'Running browser-side MobileNet Vision AI (no API key needed)...';
        try {
          const imgEl = document.getElementById('photo-preview-img');
          vision = await classifyWithMobileNet(imgEl);
        } catch {}
      }

      if (!vision) {
        loader.classList.add('hidden');
        out.innerHTML = `<div class="card-3d rounded-3xl p-6 text-center text-sm text-amber-200">Could not identify this image automatically. Try a clearer close-up photo or connect a Gemini API key in API Key Settings.</div>`;
        return;
      }

      loaderMsg.textContent = `Cross-referencing ${vision.scientificName || vision.commonName} with iNaturalist, NCBI & Bioacoustics...`;
      const enriched = await resolveSingleOrganism(vision.scientificName || vision.commonName);
      loader.classList.add('hidden');

      out.innerHTML = `
        <article class="card-3d rounded-3xl p-5 sm:p-7">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-emerald-500/15 mb-5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">${escHtml(vision.engine)}</span>
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/15 text-amber-200 border border-amber-400/30">Confidence: ${escHtml(vision.confidence || 'Estimated')}</span>
            </div>
            <button onclick="switchView('discover'); runQuery('${escJsAttr(enriched.scientificName)}')" class="text-xs font-bold text-emerald-300 hover:underline">Open Full Spotlight &rarr;</button>
          </div>

          <div class="grid md:grid-cols-12 gap-6">
            <div class="md:col-span-5 grid grid-cols-2 gap-3">
              <div>
                <div class="text-[11px] font-bold text-emerald-300/70 mb-1">Your Photo</div>
                <img src="${currentPhotoBase64}" class="w-full h-40 object-cover rounded-2xl border border-emerald-400/25" alt="Uploaded photo" />
              </div>
              <div>
                <div class="text-[11px] font-bold text-emerald-300/70 mb-1">Database Reference</div>
                ${enriched.photos[0]
                  ? `<img src="${escHtml(enriched.photos[0])}" class="w-full h-40 object-cover rounded-2xl border border-emerald-400/25" alt="Reference specimen" />`
                  : `<div class="w-full h-40 rounded-2xl bg-emerald-950/70 border border-emerald-500/20 flex items-center justify-center text-xs text-emerald-200/50">No photo</div>`}
              </div>
            </div>

            <div class="md:col-span-7">
              <h2 class="font-display text-2xl sm:text-3xl font-black text-white">${escHtml(enriched.commonName || vision.commonName)}</h2>
              <p class="text-sm italic text-emerald-300 mb-3">${escHtml(enriched.scientificName || vision.scientificName)}</p>
              <p class="text-sm text-emerald-100/85 leading-relaxed mb-3">${escHtml(enriched.description)}</p>

              <div class="grid sm:grid-cols-2 gap-3 mb-4 text-xs">
                <div class="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/15">
                  <div class="font-bold text-emerald-300 mb-1">Visual Identification Clues</div>
                  <p class="text-emerald-100/80">${escHtml(vision.visualClues || 'Matched by morphological features.')}</p>
                </div>
                <div class="p-3 rounded-xl bg-amber-950/30 border border-amber-400/25">
                  <div class="font-bold text-amber-300 mb-1">Safety &amp; Caution Note</div>
                  <p class="text-amber-100/85">${escHtml(vision.safetyNote || 'Use standard field caution.')}</p>
                </div>
              </div>

              <div id="photo-voice-box" class="mb-4"></div>

              <div class="flex flex-wrap gap-2">
                <a href="${enriched.ncbiUrls.taxonomy}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-full text-xs font-bold bg-sky-500/15 text-sky-200 border border-sky-400/30">NCBI Taxonomy &nearr;</a>
                <a href="${enriched.ncbiUrls.genome}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-200 border border-emerald-400/30">NCBI Genome &nearr;</a>
                <a href="${enriched.ncbiUrls.genbank}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-full text-xs font-bold bg-purple-500/15 text-purple-200 border border-purple-400/30">GenBank DNA &nearr;</a>
              </div>
            </div>
          </div>

          ${enriched.id ? `<div id="photo-map" class="w-full h-56 rounded-2xl overflow-hidden border border-emerald-400/20 mt-5"></div>` : ''}
        </article>`;

      mountVoicePlayer('photo-voice-box', enriched.id, enriched.scientificName, enriched.commonName);
      if (enriched.id) setTimeout(() => initLeafletMap('photo-map', enriched.id, 'photo'), 140);
    }

    // =========================================================================
    // DAILY DISCOVERIES (EUROPE PMC + INATURALIST LIVE WILDLIFE)
    // =========================================================================
    const NEWS_QUERIES = {
      all: '(TITLE:"new species" OR TITLE:"discovery" OR TITLE:"genome") AND (animals OR plants OR bacteria OR fungi OR biodiversity) SORT_DATE:y',
      animals: '(TITLE:"new species" OR TITLE:"discovery") AND (mammal OR bird OR reptile OR amphibian OR insect OR fish) SORT_DATE:y',
      plants: '(TITLE:"new species" OR TITLE:"botanical" OR TITLE:"plant") AND (flora OR botany OR orchid OR fern OR tree) SORT_DATE:y',
      microbes: '(TITLE:"new species" OR TITLE:"novel" OR TITLE:"microbiome") AND (bacterium OR bacteria OR archaea OR virus OR microorganism) SORT_DATE:y',
      fungi: '(TITLE:"new species" OR TITLE:"marine" OR TITLE:"fungus") AND (fungi OR mushroom OR coral OR deep-sea) SORT_DATE:y',
      genomics: '(TITLE:"genome" OR TITLE:"CRISPR" OR TITLE:"metagenome") AND (biodiversity OR microbiology OR plant OR animal) SORT_DATE:y'
    };

    function setNewsTab(tab) {
      currentNewsTab = tab;
      const pBtn = document.getElementById('news-tab-papers');
      const wBtn = document.getElementById('news-tab-wild');
      const filters = document.getElementById('news-topic-filters');

      if (tab === 'papers') {
        pBtn.className = 'btn-3d px-5 py-2 rounded-full text-xs sm:text-sm';
        wBtn.className = 'px-5 py-2 rounded-full text-xs sm:text-sm font-bold bg-emerald-950/90 border border-emerald-500/25 text-emerald-200 hover:bg-emerald-900 transition';
        filters.classList.remove('hidden');
        loadScienceNews('all');
      } else {
        wBtn.className = 'btn-3d px-5 py-2 rounded-full text-xs sm:text-sm';
        pBtn.className = 'px-5 py-2 rounded-full text-xs sm:text-sm font-bold bg-emerald-950/90 border border-emerald-500/25 text-emerald-200 hover:bg-emerald-900 transition';
        filters.classList.add('hidden');
        loadSpottedWildToday();
      }
    }

    function guessOrganismFromTitle(title) {
      const m = (title || '').match(/\b([A-Z][a-z]{2,}\s+[a-z]{3,})\b/);
      if (m && !/^(The|New|First|Novel|From|With|Using|Study|Global|Marine|Deep|Ancient)\b/.test(m[1])) return m[1];
      return (title || '').split(/[:—–-]/)[0].split(' ').slice(0, 3).join(' ');
    }

    async function fetchEuropePmc(topic, size = 9) {
      const q = NEWS_QUERIES[topic] || NEWS_QUERIES.all;
      const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&resultType=core&pageSize=${size}`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      return data?.resultList?.result || [];
    }

    async function loadScienceNews(topic) {
      document.querySelectorAll('.news-chip').forEach(b => {
        const active = b.dataset.topic === topic;
        b.className = active
          ? 'news-chip px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/25 border border-emerald-400/40 text-emerald-100'
          : 'news-chip px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-950/80 border border-emerald-500/20 text-emerald-200';
      });

      const grid = document.getElementById('news-grid');
      const loader = document.getElementById('news-loader');
      grid.innerHTML = '';
      loader.classList.remove('hidden');

      let items = [];
      try { items = await fetchEuropePmc(topic, 9); } catch {}
      loader.classList.add('hidden');

      if (!items.length) {
        grid.innerHTML = `<div class="col-span-full card-3d rounded-3xl p-8 text-center text-sm text-emerald-200/75">Unable to load live science feed right now. Please try again in a moment.</div>`;
        return;
      }

      grid.innerHTML = items.map((art, i) => {
        const title = stripHtml(art.title || 'Untitled Discovery');
        const abs = stripHtml(art.abstractText || 'Open-access biological discovery indexed in Europe PMC.');
        const journal = art.journalTitle || 'Life Science Journal';
        const date = art.firstPublicationDate || art.pubYear || 'Recent';
        const link = art.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${art.pmid}/` : `https://europepmc.org/search?query=${encodeURIComponent(title)}`;
        const orgGuess = guessOrganismFromTitle(title);
        const cardId = `news-exp-${i}`;

        return `
          <article class="card-3d rounded-3xl p-5 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between gap-2 text-[11px] text-emerald-300/80 font-semibold mb-2">
                <span class="truncate">${escHtml(journal)}</span>
                <span class="shrink-0 text-amber-300">${escHtml(date)}</span>
              </div>
              <h3 class="font-display font-bold text-white text-base leading-snug mb-2.5">${escHtml(title)}</h3>
              <p class="text-xs text-emerald-100/75 leading-relaxed mb-3">${escHtml(abs.slice(0, 210))}${abs.length > 210 ? '...' : ''}</p>
              <div id="${cardId}" class="hidden p-3 rounded-xl bg-indigo-950/50 border border-indigo-400/25 text-xs text-indigo-100 mb-3"></div>
            </div>
            <div class="flex flex-wrap gap-1.5 pt-3 border-t border-emerald-500/15">
              <button onclick="explainDiscovery('${cardId}', '${escJsAttr(title)}', '${escJsAttr(abs.slice(0, 500))}')" class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-indigo-200">Explain Simply</button>
              <button onclick="runQuery('${escJsAttr(orgGuess)}')" class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-200">Explore</button>
              <a href="${link}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200">Paper &nearr;</a>
              <button onclick="speakText('${escJsAttr(title + '. ' + abs.slice(0, 260))}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-950 text-emerald-200 border border-emerald-500/20">Listen</button>
            </div>
          </article>`;
      }).join('');
    }

    async function explainDiscovery(boxId, title, abstractText) {
      const box = document.getElementById(boxId);
      if (!box) return;
      box.classList.remove('hidden');
      box.textContent = 'Generating plain-English takeaway...';

      if (geminiApiKey) {
        const gem = await callGeminiApi('Explain this biological discovery in 2 simple, engaging sentences for a student.', `Title: ${title}\nAbstract: ${abstractText}`);
        if (gem.text) {
          box.innerHTML = `<strong>Plain-English Summary:</strong> ${escHtml(gem.text)}`;
          return;
        }
      }
      const firstTwo = (abstractText || title).split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
      box.innerHTML = `<strong>Key Takeaway:</strong> ${escHtml(firstTwo)}`;
    }

    async function loadSpottedWildToday() {
      const grid = document.getElementById('news-grid');
      const loader = document.getElementById('news-loader');
      grid.innerHTML = '';
      loader.classList.remove('hidden');

      try {
        const res = await fetch('https://api.inaturalist.org/v1/observations?photos=true&quality_grade=research&order=desc&order_by=created_at&per_page=12');
        const data = await res.json();
        loader.classList.add('hidden');
        const list = (data.results || []).filter(o => o.taxon && o.photos?.length);

        grid.innerHTML = list.map(o => {
          const img = o.photos[0].url.replace('square.', 'medium.');
          const cname = o.taxon.preferred_common_name || o.taxon.name;
          const sname = o.taxon.name;
          const place = o.place_guess || 'Wild Habitat';
          return `
            <article onclick="runQuery('${escJsAttr(sname)}')" class="card-3d tilt-card cursor-pointer rounded-3xl overflow-hidden flex flex-col">
              <div class="h-44 bg-emerald-950 overflow-hidden">
                <img src="${escHtml(img)}" alt="${escHtml(cname)}" class="w-full h-full object-cover" />
              </div>
              <div class="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 class="font-display font-bold text-white text-lg truncate">${escHtml(cname)}</h3>
                  <p class="text-xs italic text-emerald-300/80 truncate mb-2">${escHtml(sname)}</p>
                </div>
                <div class="text-[11px] text-emerald-200/65 flex items-center justify-between pt-2 border-t border-emerald-500/15">
                  <span class="truncate">${escHtml(place)}</span>
                  <span class="text-emerald-300 font-bold shrink-0 ml-2">Inspect &rarr;</span>
                </div>
              </div>
            </article>`;
        }).join('');
      } catch {
        loader.classList.add('hidden');
        grid.innerHTML = `<div class="col-span-full card-3d rounded-3xl p-8 text-center text-sm text-emerald-200/75">Could not load today's wild observations.</div>`;
      }
    }

    async function loadHomeNewsPreview() {
      const box = document.getElementById('home-news-preview');
      if (!box) return;
      try {
        const items = await fetchEuropePmc('all', 3);
        if (!items.length) return;
        box.innerHTML = items.map(art => {
          const title = stripHtml(art.title || 'New Discovery');
          const org = guessOrganismFromTitle(title);
          return `
            <div onclick="switchView('news')" class="card-3d cursor-pointer rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <span class="text-[10px] font-bold uppercase text-amber-300">${escHtml(art.firstPublicationDate || 'Recent')} · ${escHtml((art.journalTitle || 'Science').slice(0, 26))}</span>
                <h4 class="font-display font-bold text-white text-sm mt-1 leading-snug line-clamp-3">${escHtml(title)}</h4>
              </div>
              <div class="mt-3 pt-2 border-t border-emerald-500/15 text-[11px] text-emerald-300 font-semibold">Read Discovery &rarr;</div>
            </div>`;
        }).join('');
      } catch {}
    }

    // =========================================================================
    // MICROORGANISM DATABASE HUB
    // =========================================================================
    function renderMicrobeAtlas(cat) {
      document.querySelectorAll('.mcat-btn').forEach(b => {
        const active = b.dataset.mcat === cat;
        b.className = active
          ? 'mcat-btn px-3 py-1 rounded-full text-xs font-bold bg-sky-500/25 border border-sky-400/40 text-sky-100'
          : 'mcat-btn px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 border border-emerald-500/20 text-emerald-200';
      });

      const list = cat === 'all' ? CURATED_MICROBES : CURATED_MICROBES.filter(m => m.cat === cat);
      document.getElementById('microbe-atlas-grid').innerHTML = list.map(m => `
        <div onclick="inspectMicrobe('${escJsAttr(m.name)}', '${m.taxId}')" class="card-3d tilt-card cursor-pointer rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-400/25">${escHtml(m.cat)}</span>
              <span class="text-[10px] font-mono text-emerald-300/70">txid:${escHtml(m.taxId)}</span>
            </div>
            <h3 class="font-display font-bold text-white text-base italic leading-snug">${escHtml(m.name)}</h3>
            <p class="text-[11px] text-amber-300/85 mb-2">${escHtml(m.gram)}</p>
            <p class="text-xs text-emerald-100/75 leading-relaxed">${escHtml(m.bio)}</p>
          </div>
          <div class="mt-3 pt-2.5 border-t border-emerald-500/15 text-[11px] font-bold text-sky-300 flex items-center justify-between">
            <span>Live Genome &amp; Proteome</span><span>&rarr;</span>
          </div>
        </div>`).join('');
    }

    async function inspectMicrobe(query, presetTaxId = null) {
      const box = document.getElementById('microbe-detail-container');
      box.innerHTML = `
        <div class="card-3d rounded-3xl p-8 text-center">
          <div class="w-10 h-10 rounded-full border-4 border-sky-500/20 border-t-sky-400 animate-spin mx-auto mb-3"></div>
          <p class="text-sm text-sky-200/80">Querying NCBI Taxonomy, Datasets v2 Genome Metrics, UniProt &amp; Europe PMC for <em>${escHtml(query)}</em>...</p>
        </div>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      const ncbi = presetTaxId ? { taxId: presetTaxId, scientificName: query, division: 'Microorganism' } : await fetchNcbiTaxon(query);
      const sciName = ncbi?.scientificName || query;
      const taxId = ncbi?.taxId || presetTaxId;
      const urls = buildNcbiUrls(sciName, taxId);

      const [wiki, genome, proteome, papers] = await Promise.all([
        fetchWikiSummary(sciName),
        fetchNcbiGenomeMetrics(taxId),
        fetchUniProtProteome(taxId),
        fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`TITLE:"${sciName}"`)}&format=json&pageSize=3`)
          .then(r => r.ok ? r.json() : null)
          .then(d => d?.resultList?.result || [])
          .catch(() => [])
      ]);

      const curated = CURATED_MICROBES.find(m => m.name.toLowerCase() === sciName.toLowerCase());
      const overview = wiki?.extract || curated?.bio || `${sciName} is a documented microorganism indexed in NCBI Taxonomy and molecular databases.`;

      box.innerHTML = `
        <article class="card-3d rounded-3xl p-6 sm:p-8 border-sky-400/30">
          <div class="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-emerald-500/15 mb-5">
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-2">
                ${taxId ? `<span class="px-3 py-1 rounded-full text-xs font-mono font-bold bg-sky-500/20 text-sky-200 border border-sky-400/35">NCBI TaxID: ${escHtml(taxId)}</span>` : ''}
                ${curated?.cat ? `<span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-200 border border-emerald-400/30">${escHtml(curated.cat)}</span>` : ''}
                ${curated?.gram ? `<span class="px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/15 text-amber-200 border border-amber-400/30">${escHtml(curated.gram)}</span>` : ''}
              </div>
              <h2 class="font-display text-2xl sm:text-4xl font-black text-white italic">${escHtml(sciName)}</h2>
            </div>
            <div class="flex gap-2">
              <button onclick="speakText('${escJsAttr(sciName + '. ' + overview)}')" class="px-4 py-2 rounded-full text-xs font-bold bg-emerald-950 hover:bg-emerald-900 border border-emerald-400/25 text-emerald-200">Listen</button>
              <button onclick="saveCustomToNotebook('${escJsAttr(sciName)}', '${escJsAttr(sciName)}', '${escHtml(taxId || '')}')" class="btn-3d px-4 py-2 rounded-full text-xs">Save</button>
            </div>
          </div>

          <p class="text-sm sm:text-base text-emerald-100/85 leading-relaxed mb-6">${escHtml(overview)}</p>

          <!-- Live Genome & Proteome Telemetry -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div class="p-4 rounded-2xl bg-[#071619] border border-sky-400/25">
              <div class="text-[11px] uppercase font-bold text-sky-300/75">Genome Size</div>
              <div class="text-lg font-mono font-bold text-white mt-1">${escHtml(genome?.sizeMb || 'View NCBI')}</div>
              <div class="text-[10px] text-emerald-200/55 mt-0.5">${escHtml(genome?.accession || 'NCBI Datasets v2')}</div>
            </div>
            <div class="p-4 rounded-2xl bg-[#071619] border border-sky-400/25">
              <div class="text-[11px] uppercase font-bold text-sky-300/75">GC Content</div>
              <div class="text-lg font-mono font-bold text-emerald-300 mt-1">${escHtml(genome?.gcPercent || 'View NCBI')}</div>
              <div class="text-[10px] text-emerald-200/55 mt-0.5">Assembly: ${escHtml(genome?.level || 'Reference')}</div>
            </div>
            <div class="p-4 rounded-2xl bg-[#071619] border border-indigo-400/25">
              <div class="text-[11px] uppercase font-bold text-indigo-300/75">UniProt Proteins</div>
              <div class="text-lg font-mono font-bold text-indigo-200 mt-1">${proteome?.proteinCount ? proteome.proteinCount.toLocaleString() : 'Indexed'}</div>
              <div class="text-[10px] text-emerald-200/55 mt-0.5">${escHtml(proteome?.id || 'UniProtKB')}</div>
            </div>
            <div class="p-4 rounded-2xl bg-[#071619] border border-amber-400/25">
              <div class="text-[11px] uppercase font-bold text-amber-300/75">NCBI Assemblies</div>
              <div class="text-lg font-mono font-bold text-amber-200 mt-1">${genome?.totalCount ? genome.totalCount.toLocaleString() : 'Live'}</div>
              <div class="text-[10px] text-emerald-200/55 mt-0.5">Public Genomic Records</div>
            </div>
          </div>

          <!-- Direct Microbiology & Bioinformatics Portals -->
          <div class="flex flex-wrap gap-2 mb-6">
            <a href="${urls.taxonomy}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-xs font-bold text-sky-200">NCBI Taxonomy &nearr;</a>
            <a href="${urls.genome}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-xs font-bold text-emerald-200">NCBI Genome &nearr;</a>
            <a href="${urls.genbank}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/35 text-xs font-bold text-purple-200">GenBank DNA &nearr;</a>
            <a href="${urls.uniprot}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/35 text-xs font-bold text-indigo-200">UniProt Proteome &nearr;</a>
            <a href="${urls.bacdive}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/35 text-xs font-bold text-teal-200">BacDive (DSMZ) &nearr;</a>
            <a href="${urls.lpsn}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-400/30 text-xs font-bold text-emerald-200">LPSN &nearr;</a>
            <a href="${urls.pubmed}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-xs font-bold text-amber-200">PubMed &nearr;</a>
          </div>

          ${papers.length ? `
            <div class="pt-4 border-t border-emerald-500/15">
              <h3 class="font-display text-sm font-bold uppercase tracking-wider text-emerald-300 mb-3">Recent Microbiology Research Papers</h3>
              <div class="grid sm:grid-cols-3 gap-3">
                ${papers.map(p => `
                  <a href="${p.pmid ? 'https://pubmed.ncbi.nlm.nih.gov/' + p.pmid + '/' : 'https://europepmc.org/search?query=' + encodeURIComponent(p.title || sciName)}" target="_blank" rel="noopener" class="p-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/20 block transition">
                    <div class="text-[10px] text-amber-300 font-bold mb-1">${escHtml(p.pubYear || 'Recent')} · ${escHtml((p.journalTitle || 'Journal').slice(0, 24))}</div>
                    <div class="text-xs font-semibold text-white leading-snug line-clamp-3">${escHtml(stripHtml(p.title || ''))}</div>
                  </a>`).join('')}
              </div>
            </div>` : ''}
        </article>`;
    }

    document.getElementById('microbe-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('microbe-search-input').value.trim();
      if (q) inspectMicrobe(q);
    });

    // =========================================================================
    // AUTOCOMPLETE (RANK-FREE) & SEARCH FORM
    // =========================================================================
    const searchInput = document.getElementById('search-input');
    const acBox = document.getElementById('autocomplete-box');

    searchInput.addEventListener('input', () => {
      const val = searchInput.value.trim();
      document.getElementById('clear-btn').classList.toggle('hidden', !val);
      if (val.length < 2) {
        acBox.classList.add('hidden');
        return;
      }
      clearTimeout(acTimer);
      acTimer = setTimeout(async () => {
        const list = await fetchINatTaxa(val, 6);
        const sorted = [...list].sort((a, b) => scoreNameMatch(val, b) - scoreNameMatch(val, a)).slice(0, 5);
        if (!sorted.length) { acBox.classList.add('hidden'); return; }
        acBox.innerHTML = sorted.map(t => `
          <button type="button" onclick="runQuery('${escJsAttr(t.name)}')" class="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-emerald-900/60 text-left transition border-b border-emerald-500/10 last:border-0">
            <img src="${escHtml(t.default_photo?.square_url || '')}" alt="" class="w-9 h-9 rounded-lg object-cover bg-emerald-950 shrink-0" onerror="this.style.visibility='hidden'" />
            <div class="min-w-0">
              <div class="text-sm font-bold text-white truncate">${escHtml(t.preferred_common_name || t.name)}</div>
              <div class="text-xs italic text-emerald-300/75 truncate">${escHtml(t.name)}</div>
            </div>
          </button>`).join('');
        acBox.classList.remove('hidden');
      }, 260);
    });

    document.addEventListener('click', (e) => {
      if (!acBox.contains(e.target) && e.target !== searchInput) acBox.classList.add('hidden');
    });

    document.getElementById('search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      runQuery(searchInput.value);
    });

    function clearSearch() {
      searchInput.value = '';
      document.getElementById('clear-btn').classList.add('hidden');
      acBox.classList.add('hidden');
      searchInput.focus();
    }

    function surpriseMe() {
      const picks = ['Luscinia megarhynchos', 'Megaptera novaeangliae', 'Panthera tigris', 'Ailurus fulgens', 'Ginkgo biloba', 'Escherichia coli', 'Octopus vulgaris', 'Amanita muscaria'];
      const pick = picks[Math.floor(Math.random() * picks.length)];
      runQuery(pick);
    }

    // =========================================================================
    // FIELD NOTEBOOK
    // =========================================================================
    function renderNotebook() {
      document.getElementById('notebook-count').textContent = notebook.length;
      const listEl = document.getElementById('notebook-list');
      if (!notebook.length) {
        listEl.innerHTML = `<p class="text-sm text-emerald-200/55 text-center mt-10">No saved entries yet. Click <strong>Save</strong> on any species or microbe profile.</p>`;
        return;
      }
      listEl.innerHTML = notebook.map((item, idx) => `
        <div class="p-4 rounded-2xl bg-emerald-950/75 border border-emerald-500/20">
          <div class="flex items-start justify-between gap-2">
            <div class="cursor-pointer" onclick="toggleNotebook(false); switchView('discover'); runQuery('${escJsAttr(item.scientificName)}')">
              <div class="font-display font-bold text-white">${escHtml(item.commonName)}</div>
              <div class="text-xs italic text-emerald-300/75">${escHtml(item.scientificName)}</div>
            </div>
            <button onclick="removeNotebookItem(${idx})" class="text-xs text-rose-300/80 hover:text-rose-200">Remove</button>
          </div>
          <textarea onchange="updateNote(${idx}, this.value)" placeholder="Add lab or field notes..." class="w-full mt-2.5 p-2 rounded-xl bg-[#071510] border border-emerald-500/20 text-xs text-emerald-100 focus:outline-none focus:border-emerald-400" rows="2">${escHtml(item.note || '')}</textarea>
        </div>`).join('');
    }

    function saveCustomToNotebook(commonName, scientificName, taxId) {
      if (!notebook.some(i => i.scientificName === scientificName)) {
        notebook.unshift({ commonName, scientificName, taxId: taxId || '', note: '' });
        localStorage.setItem('tattva_notebook_v3', JSON.stringify(notebook));
        renderNotebook();
      }
      toggleNotebook(true);
    }

    function saveCurrentToNotebook() {
      if (!currentSpotlightData) return;
      saveCustomToNotebook(currentSpotlightData.commonName, currentSpotlightData.scientificName, currentSpotlightData.ncbi?.taxId || '');
      renderSpotlight(currentSpotlightData);
    }

    function updateNote(idx, val) {
      if (!notebook[idx]) return;
      notebook[idx].note = val;
      localStorage.setItem('tattva_notebook_v3', JSON.stringify(notebook));
    }

    function removeNotebookItem(idx) {
      notebook.splice(idx, 1);
      localStorage.setItem('tattva_notebook_v3', JSON.stringify(notebook));
      renderNotebook();
    }

    function toggleNotebook(open) {
      document.getElementById('notebook-drawer').classList.toggle('translate-x-full', !open);
    }

    function exportNotebook() {
      if (!notebook.length) return;
      const md = '# Tattva Field Notebook\n\n' + notebook.map(i =>
        `## ${i.commonName} (*${i.scientificName}*)\n- NCBI TaxID: ${i.taxId || 'N/A'}\n- Notes: ${i.note || 'None'}\n`
      ).join('\n');
      const blob = new Blob([md], { type: 'text/markdown' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'tattva-field-notebook.md';
      a.click();
    }

    // =========================================================================
    // COMPARE MODAL & AI SETTINGS
    // =========================================================================
    function openCompareModal() { document.getElementById('compare-modal').classList.remove('hidden'); }
    function closeCompareModal() { document.getElementById('compare-modal').classList.add('hidden'); }

    async function loadCompareSlot(slotNum) {
      const q = document.getElementById(`cmp-input-${slotNum}`).value.trim();
      if (!q) return;
      const box = document.getElementById(`cmp-slot-${slotNum}`);
      box.innerHTML = `<span class="text-emerald-300 text-xs">Loading ${escHtml(q)}...</span>`;

      const d = await resolveSingleOrganism(q);
      compareSlots[slotNum] = d;
      if (!d.found) {
        box.innerHTML = `<span class="text-amber-300 text-xs">No match found for "${escHtml(q)}".</span>`;
        return;
      }

      box.className = 'p-4 rounded-2xl bg-emerald-950/70 border border-emerald-500/20';
      box.innerHTML = `
        <div class="flex items-center gap-3 mb-3">
          ${d.photos[0] ? `<img src="${escHtml(d.photos[0])}" class="w-14 h-14 rounded-xl object-cover border border-emerald-400/25" />` : ''}
          <div>
            <h4 class="font-display font-bold text-white text-lg">${escHtml(d.commonName)}</h4>
            <p class="text-xs italic text-emerald-300">${escHtml(d.scientificName)}</p>
          </div>
        </div>
        <p class="text-xs text-emerald-100/80 leading-relaxed mb-3">${escHtml(d.description.slice(0, 220))}${d.description.length > 220 ? '...' : ''}</p>
        <div class="flex flex-wrap gap-2 text-[11px]">
          <span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-200">${d.observations.toLocaleString()} sightings</span>
          <a href="${d.ncbiUrls.taxonomy}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-200 font-bold">NCBI &nearr;</a>
        </div>`;

      if (compareSlots[1]?.found && compareSlots[2]?.found) {
        const a = compareSlots[1], b = compareSlots[2];
        const diffBox = document.getElementById('cmp-diff-box');
        diffBox.classList.remove('hidden');
        diffBox.innerHTML = `
          <div class="font-display font-bold text-emerald-300 mb-1">Key Comparison Summary</div>
          <p class="text-xs leading-relaxed">
            <strong>${escHtml(a.commonName)}</strong> (NCBI TaxID: ${escHtml(a.ncbi?.taxId || 'N/A')}, ${a.observations.toLocaleString()} sightings) vs.
            <strong>${escHtml(b.commonName)}</strong> (NCBI TaxID: ${escHtml(b.ncbi?.taxId || 'N/A')}, ${b.observations.toLocaleString()} sightings).
            ${a.status || b.status ? `Conservation: ${escHtml(a.commonName)} (${escHtml(a.status || 'Not listed')}) · ${escHtml(b.commonName)} (${escHtml(b.status || 'Not listed')}).` : ''}
          </p>`;
      }
    }

    function saveGeminiKey() {
      const inp = document.getElementById('gemini-key-input');
      if (!inp) return;
      geminiApiKey = inp.value.trim();
      localStorage.setItem('tattva_gemini_key', geminiApiKey);
      updateAiBadges();
    }
    function clearGeminiKey() {
      geminiApiKey = '';
      localStorage.removeItem('tattva_gemini_key');
      const inp = document.getElementById('gemini-key-input');
      if (inp) inp.value = '';
      updateAiBadges();
    }
    function updateAiBadges() {
      const b2 = document.getElementById('vision-engine-pill');
      const inp = document.getElementById('gemini-key-input');
      if (inp && geminiApiKey) inp.value = geminiApiKey;
      if (b2) b2.textContent = geminiApiKey ? 'Gemini 3.8 Flash Vision' : 'On-Device MobileNet AI';
    }

    // =========================================================================
    // SPEECH, PROCEDURAL FOREST AUDIO, TRIVIA & 3D TILT
    // =========================================================================
    function speakText(text) {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.98;
      window.speechSynthesis.speak(u);
    }

    function toggleForestAudio() {
      const btn = document.getElementById('audio-btn');
      if (audioRunning) {
        audioNodes.forEach(n => { try { n.stop?.(); n.disconnect?.(); } catch {} });
        audioNodes = [];
        audioRunning = false;
        btn.classList.remove('border-emerald-300', 'bg-emerald-500/30');
        return;
      }
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const bufferSize = 2 * audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          output[i] = (b0 + b1 + b2) * 0.12;
        }
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;

        const gain = audioCtx.createGain();
        gain.gain.value = 0.24;

        src.connect(filter).connect(gain).connect(audioCtx.destination);
        src.start();
        audioNodes = [src, filter, gain];
        audioRunning = true;
        btn.classList.add('border-emerald-300', 'bg-emerald-500/30');
      } catch {}
    }

    function renderSmartSenseSupport() {
      const countEl = document.getElementById('support-sticker-count');
      const labelEl = document.getElementById('support-sticker-label');
      const btn = document.getElementById('support-sticker-btn');
      if (!countEl || !labelEl || !btn) return;
      const supported = localStorage.getItem('tattva_smart_sense_supported') === '1';
      const count = Number(localStorage.getItem('tattva_smart_sense_count') || (supported ? '1' : '0'));
      countEl.textContent = count;
      labelEl.textContent = supported ? 'Supported!' : 'Support This Idea';
      if (supported) {
        btn.classList.add('bg-emerald-500/25', 'border-emerald-400/50', 'text-emerald-200');
      }
    }

    function supportSmartSense() {
      const already = localStorage.getItem('tattva_smart_sense_supported') === '1';
      if (already) return;
      const nextCount = Number(localStorage.getItem('tattva_smart_sense_count') || '0') + 1;
      localStorage.setItem('tattva_smart_sense_supported', '1');
      localStorage.setItem('tattva_smart_sense_count', String(nextCount));
      renderSmartSenseSupport();
    }

    function nextTrivia() {
      triviaIdx = (triviaIdx + 1) % TRIVIA_LIST.length;
      document.getElementById('trivia-text').textContent = TRIVIA_LIST[triviaIdx];
    }

    document.addEventListener('mousemove', (e) => {
      document.querySelectorAll('.tilt-card').forEach(card => {
        const rect = card.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          card.style.transform = `perspective(1000px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-5px) scale3d(1.01, 1.01, 1.01)`;
        } else {
          card.style.transform = '';
        }
      });
    });

    // Drag & Drop support on Photo Dropzone
    const dz = document.getElementById('photo-dropzone');
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('border-emerald-300'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('border-emerald-300'));
    dz.addEventListener('drop', async (e) => {
      e.preventDefault();
      dz.classList.remove('border-emerald-300');
      const f = e.dataTransfer?.files?.[0];
      if (f && f.type.startsWith('image/')) {
        stopLiveCamera();
        currentPhotoBase64 = await compressImageFile(f);
        showPhotoPreview(currentPhotoBase64);
      }
    });

    // =========================================================================
    // INIT
    // =========================================================================
    renderNotebook();
    renderSmartSenseSupport();
    updateNavHighlight();
    updateAiBadges();
    document.getElementById('trivia-text').textContent = TRIVIA_LIST[0];
    loadHomeNewsPreview();
