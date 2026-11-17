(() => {
    //if (window.CLIENT.name !== 'Deenya') {
    //    return
    //}



    const API_BASE = 'https://linkprewievservice-zirchik.onrender.com/api/parse?url=';
    const linkRegex = /(https?:\/\/[^\s]+)/i;
    const cache = new Map();
    const DESC_COLLAPSED_LIMIT = 200;
    const DESC_EXPANDED_LIMIT = 1000;

    // === DEBUG SYSTEM ===
    const DEBUG_LEVELS = ['error', 'warn', 'info', 'verbose'];
    const DEBUG_ENABLED = true; // ← можно выключить глобально

    function debug(level, message, ...data) {
        if (!DEBUG_ENABLED) return;
        const index = DEBUG_LEVELS.indexOf(level);
        if (index === -1) level = 'verbose';

        const prefix = `[linkPreview:${level.toUpperCase()}]`;
        const color =
            level === 'error' ? 'color:red' :
                level === 'warn'  ? 'color:orange' :
                    level === 'info'  ? 'color:lightblue' :
                        'color:gray';

        if (data.length) console.log(`%c${prefix}`, color, message, ...data);
        else console.log(`%c${prefix}`, color, message);
    }

    debug('info', '🚀 Module initialized for CyTube');

    // === 1. Process existing messages ===
    function processExistingMessages() {
        debug('info', '🔎 Scanning existing messages...');
        document.querySelectorAll('#messagebuffer > div').forEach(msgElem => {
            const text = msgElem.textContent;
            const url = text.match(linkRegex);
            if (url) {
                debug('verbose', '🆕 Found existing message with link:', url[1]);
                handleLinkPreview(msgElem, url[1]);
            }
        });
    }

    // === 2. Observe new messages ===
    const observer = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(msgElem => {
                if (msgElem.nodeType !== Node.ELEMENT_NODE) return;
                const text = msgElem.textContent;
                const url = text.match(linkRegex);
                if (url) {
                    debug('info', '🆕 New message with link detected:', url[1]);
                    handleLinkPreview(msgElem, url[1]);
                }
            });
        });
    });

    // === 3. Handle link ===
    async function handleLinkPreview(msgElem, url) {
        const start = performance.now();
        debug('verbose', `▶ Processing link: ${url}`);

        if (!msgElem || !url) {
            debug('warn', '⚠ handleLinkPreview called without msgElem or url');
            return;
        }

        if (cache.has(url)) {
            debug('info', `💾 Using cache for ${url}`);
            addLinkPreviewToChat(msgElem, cache.get(url));
            return;
        }

        let resp;
        try {
            const endpoint = `${API_BASE}${encodeURIComponent(url)}`;
            debug('verbose', '🌐 Fetching from API:', endpoint);

            resp = await fetch(endpoint);

            if (!resp.ok) {
                const text = await resp.text();
                debug('error', `❌ HTTP ${resp.status}`, text);
                return;
            }

            const meta = await resp.json();
            if (!meta) {
                debug('warn', '⚠ Empty JSON response');
                return;
            }

            debug('verbose', '📦 Metadata received:', meta);

            if (!meta.title) {
                debug('warn', '⚠ No meta.title — skipping preview generation');
                return;
            }

            cache.set(url, meta);
            debug('info', `💾 Cached (${cache.size} entries)`);

            addLinkPreviewToChat(msgElem, meta);

        } catch (err) {
            debug('error', '💥 Error during fetch/parse:', err);
        } finally {
            const duration = (performance.now() - start).toFixed(1);
            debug('info', `🕓 Processing finished in ${duration}ms`);
        }
    }

    // === 4. Create preview card ===
    function addLinkPreviewToChat(msgElem, meta) {
        if (!msgElem) {
            debug('warn', '⚠ msgElem missing, skipping card insert');
            return;
        }

        const chat = document.getElementById("messagebuffer");

        // Проверяем, находится ли пользователь внизу чата
        let isAtBottom = false;

        if (chat) {
            isAtBottom = chat.scrollTop + chat.clientHeight >= chat.scrollHeight - 10;
        }

        if (msgElem.querySelector('.link-preview')) {
            debug('verbose', 'ℹ Preview card already exists, skipping');
            return;
        }

        debug('verbose', '🧩 Building preview card...');

        const card = document.createElement('div');
        card.className = 'link-preview';
        card.style.cssText = `
        margin: 4px 0 6px 0;
        border: 1px solid #333;
        border-radius: 6px;
        overflow: hidden;
        max-width: 400px;
        background: #111;
        color: #ddd;
        font-size: 13px;
        opacity: 0;
        transition: opacity 0.3s ease;
    `;

        if (meta.image) {
            const img = document.createElement('img');
            img.src = meta.image;
            img.alt = meta.title || '';
            img.style.maxWidth = '100%';
            img.style.maxHeight = '250px';
            img.style.objectFit = 'contain';
            img.style.display  = 'block';
            img.style.margin = '0 auto';
            card.appendChild(img);
        } else {
            debug('warn', '⚠ meta.image missing');
        }

        const body = document.createElement('div');
        body.style.padding = '6px';
        body.style.flex = '1';
        body.style.alignContent = 'space-around';
        body.style.paddingLeft = "1em";

        const title = document.createElement('div');
        title.textContent = meta.title || '[No title]';
        title.style.fontWeight = 'bold';
        title.style.marginBottom = '2px';
        body.appendChild(title);

        let toggleBtn = null;
        if (meta.description) {
            const rawDesc = String(meta.description).trim();
            const desc = document.createElement('div');
            desc.className = 'link-preview-description';
            desc.style.fontSize = '12px';
            desc.style.opacity = '0.8';
            desc.style.wordBreak = 'break-word';

            if (rawDesc.length > DESC_COLLAPSED_LIMIT) {
                const collapsedText = rawDesc.slice(0, DESC_COLLAPSED_LIMIT) + '...';
                const expandedText = rawDesc.length > DESC_EXPANDED_LIMIT
                    ? rawDesc.slice(0, DESC_EXPANDED_LIMIT) + '...'
                    : rawDesc;

                let isExpanded = false;
                desc.textContent = collapsedText;
                body.appendChild(desc);

                toggleBtn = document.createElement('div');
                toggleBtn.className = 'link-preview-toggle';
                toggleBtn.setAttribute('role', 'button');
                toggleBtn.setAttribute('tabindex', '0');
                toggleBtn.title = 'Развернуть описание';
                toggleBtn.setAttribute('aria-label', 'Развернуть описание');
                toggleBtn.style.cssText = `
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 4px 0;
                    background: rgba(255, 255, 255, 0.05);
                    border-top: 1px solid #2a2a2a;
                    color: #888;
                    cursor: pointer;
                    user-select: none;
                    transition: background 0.2s ease, color 0.2s ease;
                `;

                toggleBtn.addEventListener('mouseenter', () => {
                    toggleBtn.style.background = 'rgba(255, 255, 255, 0.1)';
                    toggleBtn.style.color = '#ccc';
                });
                toggleBtn.addEventListener('mouseleave', () => {
                    toggleBtn.style.background = 'rgba(255, 255, 255, 0.05)';
                    toggleBtn.style.color = '#888';
                });

                const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                arrow.setAttribute('width', '14');
                arrow.setAttribute('height', '14');
                arrow.setAttribute('viewBox', '0 0 24 24');
                arrow.setAttribute('fill', 'none');
                arrow.setAttribute('stroke', 'currentColor');
                arrow.setAttribute('stroke-width', '2.5');
                arrow.setAttribute('stroke-linecap', 'round');
                arrow.setAttribute('stroke-linejoin', 'round');
                arrow.style.cssText = 'transition: transform 0.25s ease; pointer-events: none; display: block;';

                const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
                polyline.setAttribute('points', '6 9 12 15 18 9');
                arrow.appendChild(polyline);
                toggleBtn.appendChild(arrow);

                const toggleExpand = (e) => {
                    if (e) e.stopPropagation();
                    isExpanded = !isExpanded;
                    desc.textContent = isExpanded ? expandedText : collapsedText;
                    arrow.style.transform = isExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
                    toggleBtn.title = isExpanded ? 'Свернуть описание' : 'Развернуть описание';
                    toggleBtn.setAttribute('aria-label', isExpanded ? 'Свернуть описание' : 'Развернуть описание');
                };

                toggleBtn.addEventListener('click', toggleExpand);
                toggleBtn.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleExpand(e);
                    }
                });
            } else {
                desc.textContent = rawDesc;
                body.appendChild(desc);
            }
        } else {
            debug('warn', '⚠ meta.description missing');
        }

        card.appendChild(body);
        if (toggleBtn) {
            card.appendChild(toggleBtn);
        }
        msgElem.appendChild(card);

        // Если пользователь был внизу чата - немного прокручиваем вниз
        if (isAtBottom) {
            requestAnimationFrame(() => {
                chat.scrollBy({
                    top: 154,
                    behavior: "smooth"
                });
            });
        }

        requestAnimationFrame(() => {
            card.style.opacity = '1';
        });

        debug('info', `✅ Preview card inserted successfully into ${msgElem}`);
    }

    // === 5. Init ===
    const msgBuffer = document.getElementById('messagebuffer');
    if (msgBuffer) {
        observer.observe(msgBuffer, { childList: true });
        processExistingMessages();
    } else {
        debug('error', '❌ #messagebuffer not found — module inactive');
    }
})();
